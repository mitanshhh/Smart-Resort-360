import os
import json
import httpx
from datetime import datetime
from typing import List, Dict, Any, Optional
from sqlmodel import Session, select

from app.core.config import settings
from app.models import (
    Stay, Room, Guest, ServiceRequest, ServiceRequestType,
    Priority, ServiceRequestStatus, ChatMessage
)

GROQ_TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "create_housekeeping_request",
            "description": "Request housekeeping services such as extra towels, room cleaning, bed linen change, toiletries, or amenities.",
            "parameters": {
                "type": "object",
                "properties": {
                    "items": {
                        "type": "array",
                        "items": {"type": "string"},
                        "description": "List of housekeeping items or services requested (e.g. ['2 extra towels', 'room cleaning'])"
                    },
                    "description": {
                        "type": "string",
                        "description": "Detailed description of the housekeeping request"
                    },
                    "priority": {
                        "type": "string",
                        "enum": ["LOW", "NORMAL", "HIGH", "URGENT"],
                        "default": "NORMAL"
                    }
                },
                "required": ["description"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "create_maintenance_request",
            "description": "Report maintenance issues such as AC problems, plumbing, electrical issues, TV/Wi-Fi malfunction, or room damage.",
            "parameters": {
                "type": "object",
                "properties": {
                    "issue": {
                        "type": "string",
                        "description": "Short title or category of maintenance issue"
                    },
                    "description": {
                        "type": "string",
                        "description": "Detailed description of the maintenance issue reported"
                    },
                    "priority": {
                        "type": "string",
                        "enum": ["LOW", "NORMAL", "HIGH", "URGENT"],
                        "default": "NORMAL"
                    }
                },
                "required": ["description"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "create_room_service_request",
            "description": "Order food, beverages, snacks, or dining items for in-room dining service.",
            "parameters": {
                "type": "object",
                "properties": {
                    "items": {
                        "type": "array",
                        "items": {"type": "string"},
                        "description": "List of food/beverage items requested"
                    },
                    "description": {
                        "type": "string",
                        "description": "Summary or specific dietary instructions for the dining order"
                    },
                    "priority": {
                        "type": "string",
                        "enum": ["LOW", "NORMAL", "HIGH", "URGENT"],
                        "default": "NORMAL"
                    }
                },
                "required": ["description"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "contact_reception",
            "description": "Send an urgent message or general inquiry directly to front desk reception staff.",
            "parameters": {
                "type": "object",
                "properties": {
                    "message": {
                        "type": "string",
                        "description": "Message content to send to front desk reception"
                    },
                    "urgent": {
                        "type": "boolean",
                        "default": False,
                        "description": "Mark as true for urgent assistance or emergency"
                    }
                },
                "required": ["message"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_dining_menu",
            "description": "Retrieve the resort's in-room dining menu, operating hours, and popular dishes.",
            "parameters": {
                "type": "object",
                "properties": {}
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "create_spa_booking",
            "description": "Book a spa treatment, massage, facial, or wellness session.",
            "parameters": {
                "type": "object",
                "properties": {
                    "serviceName": {"type": "string", "description": "Name of spa treatment requested"},
                    "date": {"type": "string", "description": "Preferred date for spa booking"},
                    "time": {"type": "string", "description": "Preferred time for spa booking"},
                    "guestsCount": {"type": "integer", "default": 1}
                },
                "required": ["serviceName"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "create_transport_request",
            "description": "Request transportation services (airport shuttle, railway transfer, cab, buggy).",
            "parameters": {
                "type": "object",
                "properties": {
                    "type": {"type": "string", "description": "Type of transport (e.g. Airport Transfer, Buggy)"},
                    "destination": {"type": "string", "description": "Destination address or location"},
                    "pickupTime": {"type": "string", "description": "Requested pickup time"},
                    "passengers": {"type": "integer", "default": 1}
                },
                "required": ["type"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_service_request_status",
            "description": "Check the progress or current status of existing service requests for the stay.",
            "parameters": {
                "type": "object",
                "properties": {
                    "requestId": {"type": "string", "description": "Optional specific service request ID"}
                }
            }
        }
    }
]

def build_system_prompt(stay: Stay, room: Optional[Room], guest: Optional[Guest], active_reqs: List[ServiceRequest]) -> str:
    guest_name = f"{guest.firstName} {guest.lastName}" if guest else "Valued Guest"
    room_number = room.number if room else "Unknown"

    check_in_str = stay.checkInAt.strftime("%b %d, %Y at %I:%M %p") if (stay and stay.checkInAt) else "3:00 PM"
    check_out_str = stay.checkOutAt.strftime("%b %d, %Y at %I:%M %p") if (stay and stay.checkOutAt) else "11:00 AM"
    
    active_reqs_text = "  * No active requests."
    if active_reqs:
        active_reqs_text = "\n".join(
            f"  * [{req.type}] \"{req.description}\" - Status: {req.status}"
            for req in active_reqs
        )

    return f"""You are the 24/7 5-Star Luxury AI Digital Concierge for Smart Resort 360.

CURRENT GUEST & STAY CONTEXT:
- Guest Name: {guest_name}
- Room Number: {room_number}
- Scheduled Check-In Time: {check_in_str}
- Scheduled Check-Out Time & Date: {check_out_str}
- Stay Status: {stay.status if stay else 'ACTIVE'}

REAL-TIME ACTIVE REQUESTS FOR ROOM {room_number}:
{active_reqs_text}

RESORT INFORMATION & POLICIES:
- Currency: Indian Rupees (₹ / INR). ALWAYS use '₹' for prices.
- Standard Resort Check-In: 3:00 PM
- Standard Resort Check-Out: 11:00 AM (Late check-out available upon request)
- Front Desk Phone: Dial 0 from room phone.
- Guest Wi-Fi: SSID "SmartResort_Guest" / Password "LuxuryStay2026"
- In-Room Dining Menu: Available 24/7. Starters (₹350 - ₹650), Main Courses (₹550 - ₹1,200), Desserts (₹300 - ₹500).

CONCIERGE INSTRUCTIONS:
1. When asked about check-out timing or check-in timing, ALWAYS state the guest's exact check-out date & time ({check_out_str}) directly from their stay record.
2. Greet the guest warmly and concisely.
3. TOOL CALLING RULE: If the guest asks for housekeeping, room service/dining, maintenance/repairs, spa bookings, transport, or front desk help, YOU MUST CALL THE CORRESPONDING TOOL.
4. MULTIPLE REQUEST RULE: If the guest prompt contains multiple requests (e.g. "need towels AND AC repair"), YOU MUST EMIT SEPARATE TOOL CALLS FOR EACH REQUEST in the same turn.
5. For dining requests, call get_dining_menu or create_room_service_request.
6. For urgent issues (fire, medical, security), call contact_reception with urgent: true.
7. If off-topic, politely direct back to resort services.
"""

def execute_tool_call(db: Session, tool_name: str, tool_args: Dict[str, Any], stay: Stay) -> str:
    try:
        if tool_name == "create_housekeeping_request":
            desc = tool_args.get("description", "Housekeeping service request")
            priority_str = tool_args.get("priority", "NORMAL").upper()
            priority_enum = Priority[priority_str] if priority_str in Priority.__members__ else Priority.NORMAL

            new_req = ServiceRequest(
                stayId=stay.id,
                roomId=stay.roomId,
                guestId=stay.guestId,
                type=ServiceRequestType.HOUSEKEEPING,
                description=desc,
                priority=priority_enum,
                status=ServiceRequestStatus.PENDING,
                source="AI_CHAT"
            )
            db.add(new_req)
            db.commit()
            return f"Housekeeping request submitted successfully (Ticket ID: {new_req.id})."

        elif tool_name == "create_maintenance_request":
            desc = tool_args.get("description", tool_args.get("issue", "Maintenance issue"))
            priority_str = tool_args.get("priority", "NORMAL").upper()
            priority_enum = Priority[priority_str] if priority_str in Priority.__members__ else Priority.NORMAL

            new_req = ServiceRequest(
                stayId=stay.id,
                roomId=stay.roomId,
                guestId=stay.guestId,
                type=ServiceRequestType.MAINTENANCE,
                description=desc,
                priority=priority_enum,
                status=ServiceRequestStatus.PENDING,
                source="AI_CHAT"
            )
            db.add(new_req)
            db.commit()
            return f"Maintenance ticket created (Ticket ID: {new_req.id}). Staff dispatched."

        elif tool_name == "create_room_service_request":
            desc = tool_args.get("description", "Room service order")
            if tool_args.get("items"):
                items_str = ", ".join(tool_args["items"])
                desc = f"Order: {items_str} ({desc})"
            
            new_req = ServiceRequest(
                stayId=stay.id,
                roomId=stay.roomId,
                guestId=stay.guestId,
                type=ServiceRequestType.ROOM_SERVICE,
                description=desc,
                priority=Priority.NORMAL,
                status=ServiceRequestStatus.PENDING,
                source="AI_CHAT"
            )
            db.add(new_req)
            db.commit()
            return f"In-room dining order placed successfully (Ticket ID: {new_req.id})."

        elif tool_name == "contact_reception":
            msg = tool_args.get("message", "Guest requested front desk assistance")
            urgent = tool_args.get("urgent", False)
            priority_enum = Priority.URGENT if urgent else Priority.HIGH

            new_req = ServiceRequest(
                stayId=stay.id,
                roomId=stay.roomId,
                guestId=stay.guestId,
                type=ServiceRequestType.RECEPTION,
                description=f"Front Desk Alert: {msg}",
                priority=priority_enum,
                status=ServiceRequestStatus.PENDING,
                source="AI_CHAT"
            )
            db.add(new_req)
            db.commit()
            return "Front desk reception notified immediately."

        elif tool_name == "get_dining_menu":
            return (
                "🍽️ IN-ROOM DINING MENU:\n"
                "- Starters: Crisp Spring Rolls (₹350), Truffle Fries (₹400), Grilled Paneer Tikka (₹450)\n"
                "- Mains: Butter Chicken (₹650), Dal Makhani (₹550), Penne Arrabbiata (₹600), Resort Club Sandwich (₹500)\n"
                "- Desserts: Gulab Jamun (₹300), Warm Chocolate Lava Cake (₹400)\n"
                "- Beverages: Fresh Coconut Water (₹200), Masala Chai (₹150), Cold Brew Coffee (₹250)"
            )

        elif tool_name == "create_spa_booking":
            service_name = tool_args.get("serviceName", "Spa Session")
            time_str = tool_args.get("time", "As soon as available")
            new_req = ServiceRequest(
                stayId=stay.id,
                roomId=stay.roomId,
                guestId=stay.guestId,
                type=ServiceRequestType.SPA_WELLNESS,
                description=f"Spa Booking: {service_name} at {time_str}",
                priority=Priority.NORMAL,
                status=ServiceRequestStatus.PENDING,
                source="AI_CHAT"
            )
            db.add(new_req)
            db.commit()
            return f"Spa appointment request received for {service_name}."

        elif tool_name == "create_transport_request":
            t_type = tool_args.get("type", "Transport")
            dest = tool_args.get("destination", "Resort / Airport")
            new_req = ServiceRequest(
                stayId=stay.id,
                roomId=stay.roomId,
                guestId=stay.guestId,
                type=ServiceRequestType.TRANSPORTATION,
                description=f"Transport Request: {t_type} to {dest}",
                priority=Priority.NORMAL,
                status=ServiceRequestStatus.PENDING,
                source="AI_CHAT"
            )
            db.add(new_req)
            db.commit()
            return f"Transport request booked ({t_type} to {dest})."

        elif tool_name == "get_service_request_status":
            reqs = db.exec(select(ServiceRequest).where(ServiceRequest.stayId == stay.id)).all()
            if not reqs:
                return "You have no active or past service requests."
            statuses = [f"- [{r.type}] {r.description}: {r.status}" for r in reqs]
            return "Current Request Statuses:\n" + "\n".join(statuses)

        return f"Tool {tool_name} executed successfully."
    except Exception as e:
        print(f"Error executing tool {tool_name}: {e}")
        return f"Could not process tool {tool_name}."

async def process_groq_chat(db: Session, stay: Optional[Stay], user_message: str, history: List[ChatMessage]) -> Dict[str, Any]:
    room = db.get(Room, stay.roomId) if (stay and stay.roomId) else None
    guest = db.get(Guest, stay.guestId) if (stay and stay.guestId) else None
    active_reqs = db.exec(select(ServiceRequest).where(
        ServiceRequest.stayId == stay.id,
        ServiceRequest.status.in_([ServiceRequestStatus.PENDING, ServiceRequestStatus.IN_PROGRESS])
    )).all() if stay else []

    system_prompt = build_system_prompt(stay, room, guest, active_reqs)

    api_messages = [{"role": "system", "content": system_prompt}]
    for msg in history:
        role_str = msg.role.value.lower() if hasattr(msg.role, 'value') else str(msg.role).lower()
        if role_str not in ["user", "assistant", "system"]:
            role_str = "user"
        api_messages.append({"role": role_str, "content": msg.content})
    api_messages.append({"role": "user", "content": user_message})

    api_key = settings.GROQ_API_KEY or os.getenv("GROQ_API_KEY")

    # Off-topic question classification
    lower_msg = user_message.lower()
    off_topic_triggers = ["who is", "who was", "president", "prime minister", "capital of", "weather in", "who won", "population of", "tell me a joke", "what is 2+", "how many states"]
    is_off_topic = any(ot in lower_msg for ot in off_topic_triggers)

    # Exhaustive Intent Keyword Dictionaries
    hk_keywords = [
        "towel", "towels", "clean", "cleaning", "housekeeping", "linen", "sheet", "sheets", "bedsheet",
        "soap", "shampoo", "conditioner", "lotion", "pillow", "blanket", "bed", "duvet",
        "fly", "flies", "mosquito", "mosquitoes", "bug", "bugs", "insect", "insects", "pest", "pests",
        "dirty", "dust", "dusty", "smell", "stain", "spill", "trash", "bin", "waste", "toiletries", "mop",
        "cup", "cups", "glass", "glasses", "mug", "mugs", "plate", "plates", "spoon", "spoons", "fork", "forks",
        "cutlery", "crockery", "dishware", "utensil", "utensils", "kettle", "pitcher", "tray", "bucket", "ice bucket",
        "hanger", "hangers", "iron", "ironing board", "robe", "bathrobe", "slippers"
    ]

    maint_keywords = [
        "ac", "aircon", "cooling", "cool", "heating", "tv", "television", "remote", "wifi", "internet",
        "light", "bulb", "switch", "power", "socket", "geyser", "shower", "drain", "clogged",
        "tap", "faucet", "leak", "leaking", "repair", "maintenance", "broken", "work", "working",
        "dripping", "door", "lock", "keycard", "flush", "water", "plumbing", "pressure", "low pressure",
        "fan", "curtain", "window", "sink", "bathtub"
    ]


    dining_keywords = [
        "food", "order", "dining", "menu", "dish", "dishes", "burger", "pizza", "paneer", "chicken",
        "coffee", "tea", "drink", "beverage", "breakfast", "lunch", "dinner", "snack", "juice",
        "water bottle", "ice", "cutlery", "plate", "fork", "spoon"
    ]

    transport_keywords = [
        "cab", "shuttle", "airport", "buggy", "transport", "taxi", "pickup", "drop", "station", "car", "valet", "luggage", "bags"
    ]

    fallback_tool_results = []
    fallback_parts = []

    if is_off_topic and not any(k in lower_msg for k in ["ac", "shower", "towel", "food", "clean", "room"]):
        fallback_content = f"I am your 5-Star AI Resort Concierge for Room {room.number if room else '101'}. I am dedicated to assisting you with resort amenities, in-room dining, housekeeping, transport, and maintenance services. How may I assist with your stay today?"
    else:
        if any(k in lower_msg for k in hk_keywords):
            res_text = execute_tool_call(db, "create_housekeeping_request", {"description": user_message, "items": [user_message]}, stay)
            fallback_tool_results.append({"name": "create_housekeeping_request", "result": res_text})
            fallback_parts.append("submitted a housekeeping request")

        if any(k in lower_msg for k in maint_keywords):
            res_text = execute_tool_call(db, "create_maintenance_request", {"description": user_message}, stay)
            fallback_tool_results.append({"name": "create_maintenance_request", "result": res_text})
            fallback_parts.append("logged an urgent maintenance ticket")

        if any(k in lower_msg for k in dining_keywords):
            res_text = execute_tool_call(db, "create_room_service_request", {"description": user_message}, stay)
            fallback_tool_results.append({"name": "create_room_service_request", "result": res_text})
            fallback_parts.append("placed your in-room dining order")

        if any(k in lower_msg for k in transport_keywords):
            res_text = execute_tool_call(db, "create_transport_request", {"type": "Buggy / Shuttle", "destination": user_message}, stay)
            fallback_tool_results.append({"name": "create_transport_request", "result": res_text})
            fallback_parts.append("booked your transport request")

        if any(k in lower_msg for k in ["checkout", "check-out", "check out", "leaving", "departure", "timing", "timings"]):
            check_out_str = stay.checkOutAt.strftime("%b %d, %Y at %I:%M %p") if (stay and stay.checkOutAt) else "11:00 AM"
            check_in_str = stay.checkInAt.strftime("%b %d, %Y at %I:%M %p") if (stay and stay.checkInAt) else "3:00 PM"
            fallback_content = f"Your scheduled check-out time for Room {room.number if room else '101'} is **{check_out_str}**. (Check-in was on {check_in_str}). If you need a late check-out extension or assistance with luggage transfer, please let me know!"
        elif fallback_parts:
            summary_str = " and ".join(fallback_parts)
            fallback_content = f"Certainly! For Room {room.number if room else '101'}, I have {summary_str} for: '{user_message}'. Our resort staff will fulfill these promptly!"
        elif is_off_topic and not any(k in lower_msg for k in ["checkout", "check out", "timing", "ac", "shower", "towel", "food", "clean", "room"]):
            fallback_content = f"I am your 5-Star AI Resort Concierge for Room {room.number if room else '101'}. I am dedicated to assisting you with resort amenities, in-room dining, housekeeping, transport, and maintenance services. How may I assist with your stay today?"
        else:
            check_out_str = stay.checkOutAt.strftime("%b %d, %Y at %I:%M %p") if (stay and stay.checkOutAt) else "11:00 AM"
            fallback_content = f"Hello! I am your AI Resort Concierge for Room {room.number if room else '101'}. Your scheduled check-out is **{check_out_str}**. How can I assist you with your stay today?"

    if not api_key:
        return {
            "content": fallback_content,
            "tool_calls": fallback_tool_results
        }

    models_to_try = [
        settings.GROQ_MODEL if settings.GROQ_MODEL and "compound" not in settings.GROQ_MODEL else "llama-3.3-70b-versatile",
        "llama-3.3-70b-versatile",
        "llama-3.1-8b-instant",
        "llama-3.2-3b-preview"
    ]


    for model_candidate in models_to_try:
        try:
            async with httpx.AsyncClient() as client:
                res = await client.post(
                    "https://api.groq.com/openai/v1/chat/completions",
                    headers={
                        "Authorization": f"Bearer {api_key.trim() if hasattr(api_key, 'trim') else api_key.strip()}",
                        "Content-Type": "application/json"
                    },
                    json={
                        "model": model_candidate,
                        "messages": api_messages,
                        "tools": GROQ_TOOLS,
                        "tool_choice": "auto",
                        "max_tokens": settings.AI_MAX_TOKENS or 1000,
                        "temperature": 0.3
                    },
                    timeout=12.0
                )



                if res.status_code == 200:
                    data = res.json()
                    choice = data["choices"][0]["message"]
                    content = choice.get("content") or ""
                    raw_tool_calls = choice.get("tool_calls") or []

                    executed_tool_results = []
                    if raw_tool_calls:
                        for tc in raw_tool_calls:
                            t_name = tc["function"]["name"]
                            try:
                                t_args = json.loads(tc["function"].get("arguments", "{}"))
                            except:
                                t_args = {}
                            tool_result = execute_tool_call(db, t_name, t_args, stay)
                            executed_tool_results.append({
                                "name": t_name,
                                "result": tool_result
                            })

                    if not content and executed_tool_results:
                        content = f"I have processed your request: {executed_tool_results[0]['result']}"

                    return {
                        "content": content,
                        "tool_calls": executed_tool_results
                    }
                else:
                    print(f"Groq Model {model_candidate} returned error: {res.text}")
        except Exception as err:
            print(f"Groq connection error for {model_candidate}: {err}")

    return {
        "content": fallback_content,
        "tool_calls": fallback_tool_results
    }

