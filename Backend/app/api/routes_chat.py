from fastapi import APIRouter, Depends, Request, HTTPException
from sqlmodel import Session, select
from pydantic import BaseModel
import httpx
from datetime import datetime
from typing import Optional

from app.database import get_db
from app.models import ChatConversation, ChatMessage, Stay, Guest
from app.core.config import settings
from app.api.routes_guest import get_current_guest_stay

router = APIRouter()

@router.get("/conversations")
async def get_conversations(db: Session = Depends(get_db)):
    # In a full app, this would filter by the logged in user's ID
    # For now, just return all conversations
    statement = select(ChatConversation).order_by(ChatConversation.updatedAt.desc())
    conversations = db.exec(statement).all()
    
    result = []
    for conv in conversations:
        stay = db.get(Stay, conv.stayId) if conv.stayId else None
        guest = db.get(Guest, stay.guestId) if (stay and stay.guestId) else None
        
        result.append({
            "id": conv.id,
            "title": conv.title,
            "status": conv.status,
            "createdAt": conv.createdAt,
            "updatedAt": conv.updatedAt,
            "guest": {
                "name": f"{guest.firstName} {guest.lastName}" if guest else "Unknown"
            }
        })

    return {
        "success": True,
        "data": {
            "conversations": result
        }
    }

@router.get("/conversations/{id}/messages")
async def get_conversation_messages(id: str, db: Session = Depends(get_db)):
    conv = db.get(ChatConversation, id)
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
        
    statement = select(ChatMessage).where(ChatMessage.conversationId == id).order_by(ChatMessage.createdAt.asc())
    messages = db.exec(statement).all()
    
    return {
        "success": True,
        "data": {
            "messages": [
                {
                    "id": msg.id,
                    "role": msg.role,
                    "content": msg.content,
                    "createdAt": msg.createdAt
                } for msg in messages
            ]
        }
    }

class ChatMessageRequest(BaseModel):
    message: str
    conversationId: Optional[str] = None

@router.post("")
async def send_chat_message(req: ChatMessageRequest, stay: Stay = Depends(get_current_guest_stay), db: Session = Depends(get_db)):
    conv_id = req.conversationId
    if not conv_id:
        # Create a new conversation
        new_conv = ChatConversation(
            stayId=stay.id,
            title=req.message[:30] + "...",
            status="ACTIVE"
        )
        db.add(new_conv)
        db.commit()
        db.refresh(new_conv)
        conv_id = new_conv.id
        
    # Save user message
    user_msg = ChatMessage(
        conversationId=conv_id,
        role="user",
        content=req.message
    )
    db.add(user_msg)
    
    # Process AI reply
    ai_content = "I'm sorry, I am currently unable to process your request."
    
    if settings.GROQ_API_KEY:
        try:
            # Prepare messages context
            statement = select(ChatMessage).where(ChatMessage.conversationId == conv_id).order_by(ChatMessage.createdAt.asc())
            history = db.exec(statement).all()
            
            api_messages = [{"role": "system", "content": "You are a helpful resort assistant. Keep your answers concise and polite."}]
            for msg in history:
                api_messages.append({"role": msg.role, "content": msg.content})
            api_messages.append({"role": "user", "content": req.message})

            async with httpx.AsyncClient() as client:
                response = await client.post(
                    "https://api.groq.com/openai/v1/chat/completions",
                    headers={
                        "Authorization": f"Bearer {settings.GROQ_API_KEY}",
                        "Content-Type": "application/json"
                    },
                    json={
                        "model": settings.GROQ_MODEL or "llama3-8b-8192",
                        "messages": api_messages,
                        "max_tokens": settings.AI_MAX_TOKENS or 1000
                    },
                    timeout=15.0
                )
                
                if response.status_code == 200:
                    data = response.json()
                    ai_content = data["choices"][0]["message"]["content"]
                else:
                    print(f"Groq API Error: {response.text}")
                    ai_content = "I'm having trouble connecting to my brain right now. Please try again later!"
        except Exception as e:
            print(f"AI processing error: {e}")
            ai_content = "Sorry, an error occurred while processing your request."
    
    # Save AI response
    ai_msg = ChatMessage(
        conversationId=conv_id,
        role="assistant",
        content=ai_content
    )
    db.add(ai_msg)
    
    # Update conversation timestamp
    conv = db.get(ChatConversation, conv_id)
    if conv:
        conv.updatedAt = datetime.now()
        db.add(conv)
        
    db.commit()
    
    return {
        "success": True,
        "data": {
            "conversationId": conv_id,
            "message": {
                "role": "assistant",
                "content": ai_content
            }
        }
    }
