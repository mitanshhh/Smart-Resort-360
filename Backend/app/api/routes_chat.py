from fastapi import APIRouter, Depends, Request, HTTPException
from sqlmodel import Session, select
from pydantic import BaseModel
import httpx
from datetime import datetime, timedelta
from typing import Optional, List, Dict, Any
import json
import uuid

from app.database import get_db
from app.models import (
    ChatConversation, 
    ChatMessage, 
    Stay, 
    Guest, 
    Room, 
    GuestSession, 
    MessageRole, 
    ServiceRequest, 
    Priority, 
    ServiceRequestStatus
)
from app.core.config import settings

router = APIRouter()

def get_current_guest_session_and_stay(request: Request, db: Session = Depends(get_db)) -> tuple[GuestSession, Stay]:
    # 1. Check explicit roomCode in query params or headers
    room_param = request.query_params.get("roomCode") or request.query_params.get("room") or request.headers.get("x-room-code")
    stay = None
    if room_param:
        clean_code = str(room_param).strip().replace("room_", "").replace("Room ", "")
        room_obj = db.exec(select(Room).where(Room.number == clean_code)).first()
        if not room_obj:
            room_obj = db.exec(select(Room).where(Room.qrIdentifier == clean_code)).first()
        if room_obj:
            stay = db.exec(
                select(Stay)
                .where(Stay.roomId == room_obj.id)
                .where(Stay.status.in_(["ACTIVE", "CHECKED_IN"]))
            ).first()

    if not stay:
        cookie = request.cookies.get("guest_session")
        if cookie and cookie.startswith("guest_session_"):
            session_id = cookie.replace("guest_session_", "")
            sess = db.get(GuestSession, session_id)
            if sess:
                stay = db.get(Stay, sess.stayId)

    if not stay:
        # Fallback: find latest active/checked_in stay
        stay = db.exec(select(Stay).where(Stay.status.in_(["ACTIVE", "CHECKED_IN"]))).first()

    if not stay:
        raise HTTPException(status_code=401, detail="No active guest session found")

    # Find or create a session for this stay
    sess = db.exec(select(GuestSession).where(GuestSession.stayId == stay.id).order_by(GuestSession.createdAt.desc())).first()
    if not sess:
        sess = GuestSession(
            stayId=stay.id,
            tokenHash=uuid.uuid4().hex,
            expiresAt=datetime.utcnow() + timedelta(days=1)
        )
        db.add(sess)
        db.commit()
        db.refresh(sess)

    return sess, stay

TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "create_housekeeping_request",
            "description": "Request housekeeping services like extra towels, pillows, room cleaning, or toiletries.",
            "parameters": {
                "type": "object",
                "properties": {
                    "description": {"type": "string", "description": "Specific items or request description (e.g. '2 extra luxury bath towels')"},
                    "priority": {"type": "string", "enum": ["LOW", "NORMAL", "HIGH", "URGENT"], "default": "NORMAL"}
                },
                "required": ["description"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "create_maintenance_request",
            "description": "Report maintenance, plumbing, electrical, AC, or TV issues.",
            "parameters": {
                "type": "object",
                "properties": {
                    "description": {"type": "string", "description": "Details of the maintenance issue (e.g. 'Air conditioner not cooling properly')"},
                    "priority": {"type": "string", "enum": ["LOW", "NORMAL", "HIGH", "URGENT"], "default": "NORMAL"}
                },
                "required": ["description"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "create_room_service_request",
            "description": "Order food, beverages, snacks, or in-room dining items.",
            "parameters": {
                "type": "object",
                "properties": {
                    "description": {"type": "string", "description": "Items ordered (e.g. 'Club Sandwich and Fresh Watermelon Juice')"}
                },
                "required": ["description"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "create_transport_request",
            "description": "Arrange airport shuttle, taxi, railway station transfer, or golf buggy ride.",
            "parameters": {
                "type": "object",
                "properties": {
                    "description": {"type": "string", "description": "Transportation details and pickup time"}
                },
                "required": ["description"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "contact_reception",
            "description": "Connect guest with the Front Desk reception for inquiries or urgent front desk matters.",
            "parameters": {
                "type": "object",
                "properties": {
                    "message": {"type": "string", "description": "Message for front desk staff"}
                },
                "required": ["message"]
            }
        }
    }
]

@router.get("/conversations")
async def get_conversations(
    sess_stay: tuple[GuestSession, Stay] = Depends(get_current_guest_session_and_stay),
    db: Session = Depends(get_db)
):
    sess, stay = sess_stay
    statement = select(ChatConversation).where(ChatConversation.stayId == stay.id).order_by(ChatConversation.updatedAt.desc())
    conversations = db.exec(statement).all()

    return {
        "success": True,
        "data": {
            "conversations": [
                {
                    "id": conv.id,
                    "title": conv.title or "Concierge Chat",
                    "createdAt": conv.createdAt.isoformat() if conv.createdAt else None,
                    "updatedAt": conv.updatedAt.isoformat() if conv.updatedAt else None,
                } for conv in conversations
            ]
        }
    }

class CreateConversationRequest(BaseModel):
    title: Optional[str] = "New Chat"

@router.post("/conversations")
async def create_conversation(
    req: CreateConversationRequest,
    sess_stay: tuple[GuestSession, Stay] = Depends(get_current_guest_session_and_stay),
    db: Session = Depends(get_db)
):
    sess, stay = sess_stay
    new_conv = ChatConversation(
        sessionId=sess.id,
        stayId=stay.id,
        title=req.title or "New Chat"
    )
    db.add(new_conv)
    db.commit()
    db.refresh(new_conv)

    return {
        "success": True,
        "data": {
            "conversation": {
                "id": new_conv.id,
                "title": new_conv.title or "New Chat"
            }
        }
    }

@router.get("")
async def get_chat_messages(
    conversationId: Optional[str] = None,
    sess_stay: tuple[GuestSession, Stay] = Depends(get_current_guest_session_and_stay),
    db: Session = Depends(get_db)
):
    sess, stay = sess_stay
    target_conv_id = conversationId

    if not target_conv_id:
        # Default to latest conversation for this stay
        stmt = select(ChatConversation).where(ChatConversation.stayId == stay.id).order_by(ChatConversation.updatedAt.desc())
        latest = db.exec(stmt).first()
        if latest:
            target_conv_id = latest.id

    if not target_conv_id:
        return {"success": True, "data": {"messages": []}}

    stmt = select(ChatMessage).where(ChatMessage.conversationId == target_conv_id).order_by(ChatMessage.createdAt.asc())
    messages = db.exec(stmt).all()

    return {
        "success": True,
        "data": {
            "messages": [
                {
                    "id": msg.id,
                    "role": msg.role.value if hasattr(msg.role, "value") else str(msg.role),
                    "content": msg.content,
                    "toolCalls": msg.toolCalls,
                    "toolResults": msg.toolResults,
                    "createdAt": msg.createdAt.isoformat() if msg.createdAt else None
                } for msg in messages
            ]
        }
    }

@router.get("/conversations/{id}/messages")
async def get_conv_messages_by_id(
    id: str,
    db: Session = Depends(get_db)
):
    stmt = select(ChatMessage).where(ChatMessage.conversationId == id).order_by(ChatMessage.createdAt.asc())
    messages = db.exec(stmt).all()

    return {
        "success": True,
        "data": {
            "messages": [
                {
                    "id": msg.id,
                    "role": msg.role.value if hasattr(msg.role, "value") else str(msg.role),
                    "content": msg.content,
                    "toolCalls": msg.toolCalls,
                    "toolResults": msg.toolResults,
                    "createdAt": msg.createdAt.isoformat() if msg.createdAt else None
                } for msg in messages
            ]
        }
    }

class ChatMessageRequest(BaseModel):
    message: str
    conversationId: Optional[str] = None
    stream: Optional[bool] = False

@router.post("")
async def send_chat_message(
    req: ChatMessageRequest,
    sess_stay: tuple[GuestSession, Stay] = Depends(get_current_guest_session_and_stay),
    db: Session = Depends(get_db)
):
    sess, stay = sess_stay
    guest = db.get(Guest, stay.guestId)
    room = db.get(Room, stay.roomId)

    conv_id = req.conversationId
    conv = db.get(ChatConversation, conv_id) if conv_id else None

    if not conv:
        # Create a new conversation
        conv = ChatConversation(
            sessionId=sess.id,
            stayId=stay.id,
            title=(req.message[:30] + "...") if len(req.message) > 30 else req.message
        )
        db.add(conv)
        db.commit()
        db.refresh(conv)

    conv_id = conv.id

    # Save user message
    user_msg = ChatMessage(
        conversationId=conv_id,
        role=MessageRole.USER,
        content=req.message
    )
    db.add(user_msg)
    db.commit()

    # Build context for LLM
    guest_name = f"{guest.firstName} {guest.lastName}" if guest else "Valued Guest"
    room_num = room.number if room else "101"
    room_type = room.type if room else "STANDARD"

    system_prompt = (
        f"You are the 5-Star Luxury AI Concierge for Celestial Resort. "
        f"You are speaking with {guest_name} in Room {room_num} ({room_type}). "
        f"Resort Information: "
        f"- WiFi SSID: CelestialResort_5G, Password: WelcomeGuest2024. "
        f"- In-Room Dining & Bar: 24/7 gourmet dining, Indian specialties, pizzas, cocktails. "
        f"- Amenities: Heated oceanfront Infinity Pool (7:00 AM - 10:00 PM), Sunrise Cafe & Bakery (6:30 AM - 11:00 AM), Serenity Spa. "
        f"- Travel Desk: Airport shuttle, luxury sedans, scooter rentals. "
        f"Guidelines: "
        f"1. Be warm, polite, and professional. "
        f"2. Whenever the guest asks for items (extra towels, cleaning, soap, pillows), CALL create_housekeeping_request. "
        f"3. Whenever the guest reports an issue (AC not cooling, TV not working, plumbing), CALL create_maintenance_request. "
        f"4. Whenever the guest orders food or drinks, CALL create_room_service_request. "
        f"5. Whenever the guest asks for a ride or shuttle, CALL create_transport_request. "
        f"6. Whenever the guest needs front desk or emergency staff, CALL contact_reception. "
        f"7. If you call a tool, state clearly what action was taken."
    )

    # Fetch previous messages for context
    stmt = select(ChatMessage).where(ChatMessage.conversationId == conv_id).order_by(ChatMessage.createdAt.asc())
    history = db.exec(stmt).all()

    api_messages = [{"role": "system", "content": system_prompt}]
    for m in history[-8:]:  # keep last 8 messages for context
        role_str = "user" if m.role == MessageRole.USER else "assistant"
        api_messages.append({"role": role_str, "content": m.content})

    ai_content = "I have received your message. How else may I assist you with your stay today?"
    tool_calls_data = None
    tool_results_data = None

    if settings.GROQ_API_KEY:
        models_to_try = ["openai/gpt-oss-20b", "openai/gpt-oss-120b", "qwen/qwen3.6-27b"]
        for model_name in models_to_try:
            try:
                async with httpx.AsyncClient() as client:
                    response = await client.post(
                        "https://api.groq.com/openai/v1/chat/completions",
                        headers={
                            "Authorization": f"Bearer {settings.GROQ_API_KEY}",
                            "Content-Type": "application/json"
                        },
                        json={
                            "model": model_name,
                            "messages": api_messages,
                            "tools": TOOLS,
                            "tool_choice": "auto",
                            "max_tokens": 1000
                        },
                        timeout=12.0
                    )

                    if response.status_code == 200:
                        data = response.json()
                        choice = data["choices"][0]
                        message_obj = choice.get("message", {})
                        raw_content = message_obj.get("content") or ""
                        groq_tool_calls = message_obj.get("tool_calls")

                        if groq_tool_calls and len(groq_tool_calls) > 0:
                            tool_calls_data = []
                            tool_results_data = []

                            for tc in groq_tool_calls:
                                fn_name = tc.get("function", {}).get("name")
                                fn_args = {}
                                try:
                                    fn_args = json.loads(tc.get("function", {}).get("arguments", "{}"))
                                except:
                                    pass

                                tool_calls_data.append({
                                    "id": tc.get("id", f"call_{uuid.uuid4().hex[:8]}"),
                                    "name": fn_name,
                                    "arguments": fn_args
                                })

                                # Execute tool and create ServiceRequest
                                desc = fn_args.get("description") or fn_args.get("message") or req.message
                                req_type = "OTHER"
                                if "housekeeping" in fn_name:
                                    req_type = "HOUSEKEEPING"
                                elif "maintenance" in fn_name:
                                    req_type = "MAINTENANCE"
                                elif "room_service" in fn_name:
                                    req_type = "ROOM_SERVICE"
                                elif "transport" in fn_name:
                                    req_type = "TRANSPORT"
                                elif "reception" in fn_name:
                                    req_type = "RECEPTION"

                                new_ticket = ServiceRequest(
                                    stayId=stay.id,
                                    roomId=stay.roomId,
                                    guestId=stay.guestId,
                                    type=req_type,
                                    description=desc,
                                    priority=Priority.NORMAL,
                                    status=ServiceRequestStatus.PENDING,
                                    source="CHAT"
                                )
                                db.add(new_ticket)
                                db.commit()
                                db.refresh(new_ticket)

                                tool_results_data.append({
                                    "name": fn_name,
                                    "result": {
                                        "requestId": new_ticket.id,
                                        "status": "DISPATCHED",
                                        "roomNumber": room_num,
                                        "type": req_type,
                                        "description": desc
                                    }
                                })

                            if not raw_content.strip():
                                ai_content = f"I have dispatched a work order for {req_type.replace('_', ' ').lower()} to our resort staff for Room {room_num} right away!"
                            else:
                                ai_content = raw_content
                        else:
                            if raw_content.strip():
                                ai_content = raw_content

                        break  # Success, exit fallback loop
                    else:
                        print(f"[Groq API Error {model_name}] {response.status_code}: {response.text[:150]}")
            except Exception as ex:
                print(f"[Groq API Exception {model_name}] {ex}")

    # Save AI response
    ai_msg = ChatMessage(
        conversationId=conv_id,
        role=MessageRole.ASSISTANT,
        content=ai_content,
        toolCalls=tool_calls_data,
        toolResults=tool_results_data
    )
    db.add(ai_msg)

    # Update conversation timestamp
    conv.updatedAt = datetime.utcnow()
    db.add(conv)
    db.commit()
    db.refresh(ai_msg)

    return {
        "success": True,
        "data": {
            "conversationId": conv_id,
            "message": {
                "id": ai_msg.id,
                "role": "ASSISTANT",
                "content": ai_content,
                "toolCalls": tool_calls_data,
                "toolResults": tool_results_data,
                "createdAt": ai_msg.createdAt.isoformat() if ai_msg.createdAt else None
            }
        }
    }
