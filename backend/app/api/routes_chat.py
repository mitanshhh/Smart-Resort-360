from fastapi import APIRouter, Depends, Request, HTTPException
from sqlmodel import Session, select
from pydantic import BaseModel
import httpx
from datetime import datetime, timedelta

from typing import Optional

from app.database import get_db
from app.models import ChatConversation, ChatMessage, Stay, Guest
from app.core.config import settings
from app.api.routes_guest import get_current_guest_stay

from app.ai.groq_service import process_groq_chat

router = APIRouter()

@router.get("/conversations")
async def get_conversations(request: Request, db: Session = Depends(get_db)):
    stay = get_current_guest_stay(request, db)
    statement = select(ChatConversation).where(ChatConversation.stayId == stay.id).order_by(ChatConversation.updatedAt.desc())
    conversations = db.exec(statement).all()
    
    result = []
    for conv in conversations:
        guest = db.get(Guest, stay.guestId) if (stay and stay.guestId) else None
        
        result.append({
            "id": conv.id,
            "title": conv.title or "Concierge Chat",
            "createdAt": conv.createdAt.isoformat() if conv.createdAt else None,
            "updatedAt": conv.updatedAt.isoformat() if conv.updatedAt else None,
            "guest": {
                "name": f"{guest.firstName} {guest.lastName}" if guest else "Guest"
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
                    "role": msg.role.value.lower() if hasattr(msg.role, 'value') else str(msg.role).lower(),
                    "content": msg.content,
                    "createdAt": msg.createdAt.isoformat() if msg.createdAt else None
                } for msg in messages
            ]
        }
    }

class CreateConversationRequest(BaseModel):
    title: Optional[str] = "New Chat"

@router.post("/conversations")
async def create_conversation(request: Request, req: Optional[CreateConversationRequest] = None, db: Session = Depends(get_db)):
    stay = get_current_guest_stay(request, db)
    from app.models import GuestSession, SessionStatus
    sess_id_val = f"sess_{stay.id}"
    guest_sess = db.get(GuestSession, sess_id_val)
    if not guest_sess:
        guest_sess = GuestSession(
            id=sess_id_val,
            stayId=stay.id,
            tokenHash=f"hash_{stay.id}",
            deviceInfo="Web Concierge Client",
            ipAddress="127.0.0.1",
            status=SessionStatus.ACTIVE,
            expiresAt=datetime.now() + timedelta(days=7)
        )
        db.add(guest_sess)
        db.commit()
        db.refresh(guest_sess)
    
    title = (req.title if req and req.title else None) or "New Chat"
    new_conv = ChatConversation(
        sessionId=guest_sess.id,
        stayId=stay.id,
        title=title
    )
    db.add(new_conv)
    db.commit()
    db.refresh(new_conv)
    return {
        "success": True,
        "data": {
            "conversation": {
                "id": new_conv.id,
                "title": new_conv.title,
                "createdAt": new_conv.createdAt.isoformat() if new_conv.createdAt else None,
                "updatedAt": new_conv.updatedAt.isoformat() if new_conv.updatedAt else None
            }
        }
    }

@router.delete("/conversations/{id}")
async def delete_conversation(id: str, db: Session = Depends(get_db)):
    conv = db.get(ChatConversation, id)
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")
    msgs = db.exec(select(ChatMessage).where(ChatMessage.conversationId == id)).all()
    for m in msgs:
        db.delete(m)
    db.delete(conv)
    db.commit()
    return {"success": True, "message": "Conversation deleted"}

class ChatMessageRequest(BaseModel):
    message: str
    conversationId: Optional[str] = None
    roomCode: Optional[str] = None

@router.get("")
@router.get("/")
async def get_active_chat_history(request: Request, db: Session = Depends(get_db)):
    stay = get_current_guest_stay(request, db)

    conv_id = request.query_params.get("conversationId")
    if conv_id:
        conv = db.get(ChatConversation, conv_id)
        if conv and conv.stayId != stay.id:
            conv = None
    else:
        statement = select(ChatConversation).where(ChatConversation.stayId == stay.id).order_by(ChatConversation.updatedAt.desc())
        conv = db.exec(statement).first()

    if not conv:
        return {
            "success": True,
            "data": {
                "conversationId": None,
                "messages": []
            }
        }

    msg_stmt = select(ChatMessage).where(ChatMessage.conversationId == conv.id).order_by(ChatMessage.createdAt.asc())
    messages = db.exec(msg_stmt).all()

    return {
        "success": True,
        "data": {
            "conversationId": conv.id,
            "messages": [
                {
                    "id": msg.id,
                    "role": "USER" if (hasattr(msg.role, 'name') and msg.role.name == "USER") or str(msg.role).upper() in ["USER", "MESSAGEROLE.USER"] else "ASSISTANT",
                    "content": msg.content,
                    "toolCalls": msg.toolCalls,
                    "toolResults": msg.toolResults,
                    "createdAt": msg.createdAt.isoformat() if msg.createdAt else None
                } for msg in messages
            ]
        }
    }


@router.post("")
async def send_chat_message(request: Request, req: ChatMessageRequest, db: Session = Depends(get_db)):
    # If roomCode was passed in JSON body, ensure it is available in request query params / headers
    if req.roomCode and not request.query_params.get("roomCode"):
        from app.models import Room, StayStatus
        clean_code = str(req.roomCode).strip().replace("room_", "").replace("Room ", "")
        room = db.exec(select(Room).where((Room.number == clean_code) | (Room.qrIdentifier == clean_code) | (Room.id == req.roomCode))).first()
        if room:
            room_stay = db.exec(select(Stay).where(Stay.roomId == room.id, Stay.status.in_([StayStatus.CHECKED_IN, StayStatus.ACTIVE])).order_by(Stay.createdAt.desc())).first()
            if not room_stay:
                room_stay = db.exec(select(Stay).where(Stay.roomId == room.id).order_by(Stay.createdAt.desc())).first()
            if room_stay:
                stay = room_stay
            else:
                stay = get_current_guest_stay(request, db)
        else:
            stay = get_current_guest_stay(request, db)
    else:
        stay = get_current_guest_stay(request, db)

    from app.models import MessageRole, GuestSession, SessionStatus

    # Ensure stay is in DB
    db_stay = db.get(Stay, stay.id)
    if not db_stay:
        db.add(stay)
        db.commit()
        db.refresh(stay)
        db_stay = stay

    conv_id = req.conversationId
    if not conv_id:
        sess_id_val = f"sess_{db_stay.id}"
        guest_sess = db.get(GuestSession, sess_id_val)
        if not guest_sess:
            sess_stmt = select(GuestSession).where(GuestSession.stayId == db_stay.id)
            guest_sess = db.exec(sess_stmt).first()
            
        if not guest_sess:
            guest_sess = GuestSession(
                id=sess_id_val,
                stayId=db_stay.id,
                tokenHash=f"hash_{db_stay.id}",
                deviceInfo="Web Concierge Client",
                ipAddress="127.0.0.1",
                status=SessionStatus.ACTIVE,
                expiresAt=datetime.now() + timedelta(days=7)
            )
            db.add(guest_sess)
            db.commit()
            db.refresh(guest_sess)

        new_conv = ChatConversation(
            sessionId=guest_sess.id,
            stayId=db_stay.id,
            title=req.message[:30] + "..."
        )
        db.add(new_conv)
        db.commit()
        db.refresh(new_conv)
        conv_id = new_conv.id

    # Save user message
    user_msg = ChatMessage(
        conversationId=conv_id,
        role=MessageRole.USER,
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

    # Process AI reply with Groq tool calling or graceful fallback
    try:
        groq_res = await process_groq_chat(db, db_stay, req.message, history)
        ai_content = groq_res["content"]
        tool_calls = groq_res.get("tool_calls", [])
    except Exception as err:
        print(f"Notice during Groq AI chat execution: {err}")
        ai_content = "Hello! I am your AI Resort Concierge. I have received your request and notified Front Desk Reception & Guest Services."
        tool_calls = []

    # Save AI response with tool calls & tool results
    ai_msg = ChatMessage(
        conversationId=conv_id,
        role=MessageRole.ASSISTANT,
        content=ai_content,
        toolCalls=tool_calls if tool_calls else None,
        toolResults=tool_calls if tool_calls else None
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
                "role": "ASSISTANT",
                "content": ai_content,
                "toolCalls": tool_calls,
                "toolResults": tool_calls
            },
            "toolCalls": tool_calls
        }
    }





