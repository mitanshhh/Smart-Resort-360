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

from app.ai.groq_service import process_groq_chat

router = APIRouter()

@router.get("/conversations")
async def get_conversations(db: Session = Depends(get_db)):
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
    db.commit()
    
    # Fetch previous history
    statement = select(ChatMessage).where(
        ChatMessage.conversationId == conv_id,
        ChatMessage.id != user_msg.id
    ).order_by(ChatMessage.createdAt.asc())
    history = db.exec(statement).all()

    # Process AI reply with Groq tool calling
    groq_res = await process_groq_chat(db, stay, req.message, history)
    ai_content = groq_res["content"]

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
            },
            "toolCalls": groq_res.get("tool_calls", [])
        }
    }

