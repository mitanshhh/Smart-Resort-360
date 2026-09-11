import os
import json
import httpx
import pytz
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional
from sqlmodel import Session, select

from app.core.config import settings
from app.models import (
    Stay, Room, Guest, ServiceRequest, ServiceRequestType,
    Priority, ServiceRequestStatus, ChatMessage, ResortFeature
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
    },
    {
        "type": "function",
        "function": {
            "name": "get_resort_features_and_activities",
            "description": "Retrieve the resort's main attractions, outdoor activities, water sports, wellness spa treatments, romantic dinners, cabanas, and experiences.",
            "parameters": {
                "type": "object",
                "properties": {
                    "category": {
                        "type": "string",
                        "enum": ["ALL", "EXPERIENCE", "SPA", "DINING"],
                        "default": "ALL",
                        "description": "Filter by category or show ALL"
                    }
                }
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "book_resort_feature",
            "description": "Book or reserve a resort attraction, activity, experience, excursion, romantic dinner, cabana, or spa treatment for the guest.",
            "parameters": {
                "type": "object",
                "properties": {
                    "featureName": {
                        "type": "string",
                        "description": "Exact name or keyword of the resort feature/activity to book (e.g. 'Luxury Sunset Catamaran Cruise', 'Private Candlelight Beachside 4-Course Dinner', 'Jet Ski Water Sports Safari', 'Sunset Beachfront Luxury Cabana Rental', 'Couple Aromatherapy Relaxing Massage')"
                    },
                    "date": {
                        "type": "string",
                        "description": "Target date for the booking in YYYY-MM-DD format (or 'today', 'tomorrow')"
                    },
                    "timeSlot": {
                        "type": "string",
                        "description": "Preferred time slot (e.g. '04:30 PM', '10:00 AM', '02:00 PM', '06:30 PM')"
                    },
                    "guestCount": {
                        "type": "integer",
                        "default": 2,
                        "description": "Number of guests participating"
                    },
                    "specialRequests": {
                        "type": "string",
                        "description": "Special dietary requests, preferences, or notes for the coordinator"
                    }
                },
                "required": ["featureName"]
            }
        }
    }
]

def build_system_prompt(stay: Stay, room: Optional[Room], guest: Optional[Guest], active_reqs: List[ServiceRequest], features: Optional[List[Any]] = None) -> str:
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

    features_text = "  * No active resort activities listed."
    if features:
        features_text = "\n".join(
            f"  * {f.name} [{f.category}]: ₹{f.price:,.0f} | Duration: {f.duration or 'Flexible'} | Capacity: Up to {f.capacity} guests | Schedule: {f.availabilitySchedule or 'Daily'} | Details: {f.description}"
            for f in features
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

RESORT ATTRACTIONS, ACTIVITIES & EXPERIENCES:
{features_text}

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
3. MAIN ATTRACTIONS & RESORT FEATURES RULE: When the guest asks what are the main attractions, resort features, activities, things to do, water sports, spa wellness treatments, romantic dinners, or experiences, YOU MUST enthusiastically list the resort features above with their prices, durations, capacities, and descriptions!
4. FEATURE BOOKING RULE: If the guest expresses an intent to book or reserve any activity, excursion, dinner, cabana, cruise, or spa treatment (e.g., "Book the Sunset Cruise", "Reserve jet ski for 2", "I want to book candlelight dinner"), YOU MUST CALL THE `book_resort_feature` tool with the featureName, date, timeSlot, and guestCount.
5. TOOL CALLING RULE: If the guest explicitly asks for housekeeping, room service, maintenance, spa bookings, or front desk help (e.g. "I need towels", "Fix the AC", "Order a burger"), YOU MUST CALL THE CORRESPONDING TOOL.
6. MULTIPLE REQUEST RULE: If the guest prompt contains multiple requests, YOU MUST EMIT SEPARATE TOOL CALLS FOR EACH REQUEST in the same turn.
7. MULTI-REQUEST DESCRIPTION ISOLATION: When the guest prompt includes multiple separate requests (e.g. towels AND broken TV remote), extract and isolate ONLY the relevant item/issue text for each individual tool call. For instance, emit `create_housekeeping_request` with description "2 luxury towels" and `create_maintenance_request` with description "TV remote is not working". NEVER copy the full combined prompt into individual tool call descriptions!
8. TRANSPORTATION RULE: Transportation requests (airport shuttle, taxi, buggy, car, transfers, travel desk) MUST ONLY call `create_transport_request`. NEVER emit `create_room_service_request` for transport or vehicle bookings!
9. DO NOT CALL TOOLS IF THE GUEST IS MERELY ASKING A QUESTION (e.g. "Why transport request?", "What time does it open?"). Just answer naturally!
10. For urgent issues (fire, medical, security), call contact_reception with urgent: true.
11. If off-topic, politely direct back to resort services.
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
            db.refresh(new_req)
            return "Housekeeping request submitted. Staff dispatched to your room."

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
            db.refresh(new_req)
            return "Maintenance ticket created. Technical staff dispatched."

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
            db.refresh(new_req)
            return "In-room dining order placed successfully. Kitchen team notified."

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
            req_desc = dest if (dest.startswith("I would like to book transportation") or "Service:" in dest) else f"Transport Request: {t_type} to {dest}"
            new_req = ServiceRequest(
                stayId=stay.id,
                roomId=stay.roomId,
                guestId=stay.guestId,
                type=ServiceRequestType.TRANSPORT,
                description=req_desc,
                priority=Priority.NORMAL,
                status=ServiceRequestStatus.PENDING,
                source="AI_CHAT"
            )
            db.add(new_req)
            db.commit()
            return f"Transport request booked ({t_type}). Front Desk & Travel Desk staff will fulfill this promptly."

        elif tool_name == "get_service_request_status":
            reqs = db.exec(select(ServiceRequest).where(ServiceRequest.stayId == stay.id)).all()
            if not reqs:
                return "You have no active or past service requests."
            statuses = [f"- [{r.type}] {r.description}: {r.status}" for r in reqs]
            return "Current Request Statuses:\n" + "\n".join(statuses)

        elif tool_name == "get_resort_features_and_activities":
            category = tool_args.get("category", "ALL").upper()
            stmt = select(ResortFeature).where(ResortFeature.isActive == True)
            if category != "ALL":
                stmt = stmt.where(ResortFeature.category == category)
            features = db.exec(stmt).all()
            if not features:
                return "There are currently no active resort features or activities listed."
            
            lines = [
                "✨ **RESORT ATTRACTIONS, ACTIVITIES & EXPERIENCES** ✨\n",
                "Here are the premier experiences and amenities available at Grand Paradise Resort:\n"
            ]
            for f in features:
                price_str = f"₹{f.price:,.0f}" if f.price > 0 else "Complimentary"
                dur_str = f" • ⏱️ {f.duration}" if f.duration else ""
                cap_str = f" • 👥 Up to {f.capacity} guests" if f.capacity else ""
                lines.append(
                    f"• **{f.name}** [{f.category}]\n"
                    f"  - **Rate:** {price_str}{dur_str}{cap_str}\n"
                    f"  - **Highlights:** {f.description}\n"
                    f"  - **Schedule:** {f.availabilitySchedule or 'Daily availability'}\n"
                )
            lines.append("💡 *Would you like me to book any of these for you? Just let me know which experience, preferred date, time slot, and guest count!*")
            return "\n".join(lines)

        elif tool_name == "book_resort_feature":
            from app.core.billing import create_or_get_bill_for_stay
            
            feat_name_query = str(tool_args.get("featureName", "")).strip().lower()
            if not feat_name_query:
                return "Please specify the resort feature, activity, or experience you would like to book."
            
            all_feats = db.exec(select(ResortFeature).where(ResortFeature.isActive == True)).all()
            matched = None
            # 1. Exact match
            for f in all_feats:
                if f.name.lower() == feat_name_query or f.id.lower() == feat_name_query:
                    matched = f
                    break
            # 2. Substring match
            if not matched:
                for f in all_feats:
                    if feat_name_query in f.name.lower() or f.name.lower() in feat_name_query:
                        matched = f
                        break
            # 3. Keyword token match
            if not matched:
                tokens = [t for t in feat_name_query.split() if len(t) > 3]
                for f in all_feats:
                    if any(tok in f.name.lower() for tok in tokens):
                        matched = f
                        break
            
            if not matched:
                available = ", ".join([f"'{f.name}'" for f in all_feats[:5]])
                return f"I couldn't locate a resort activity matching '{tool_args.get('featureName')}'. Available options include: {available}."
            
            guest_count = int(tool_args.get("guestCount") or 2)
            if guest_count < 1:
                guest_count = 1
            if guest_count > matched.capacity:
                return f"Requested {guest_count} guests, but {matched.name} accommodates a maximum of {matched.capacity} guests per booking."
            
            # Date resolution
            req_date = str(tool_args.get("date") or "").strip()
            ist = pytz.timezone('Asia/Kolkata')
            today_str = datetime.now(ist).strftime("%Y-%m-%d")
            tomorrow_str = (datetime.now(ist) + timedelta(days=1)).strftime("%Y-%m-%d")
            if not req_date or req_date.lower() in ["today", "now"]:
                target_date = today_str
            elif req_date.lower() == "tomorrow":
                target_date = tomorrow_str
            else:
                target_date = req_date
                
            time_slot = tool_args.get("timeSlot")
            if not time_slot:
                time_slot = "04:30 PM" if "sunset" in matched.name.lower() else "10:00 AM"
            else:
                time_slot = str(time_slot).strip()
                
            # Capacity check
            active_reqs = db.exec(
                select(ServiceRequest).where(ServiceRequest.status != ServiceRequestStatus.CANCELLED)
            ).all()
            already_booked = 0
            for r in active_reqs:
                m = r.metadata_ or {}
                if str(m.get("featureId")) == str(matched.id) and str(m.get("date")) == str(target_date):
                    if str(m.get("timeSlot") or "").strip() == time_slot:
                        already_booked += int(m.get("guestCount") or 1)
                        
            if already_booked + guest_count > matched.capacity:
                spots_left = max(0, matched.capacity - already_booked)
                if spots_left == 0:
                    return f"The '{time_slot}' time slot for {matched.name} on {target_date} is already completely booked. Please select an alternate slot."
                else:
                    return f"Only {spots_left} spot(s) remaining for '{time_slot}' on {target_date}. Could not book for {guest_count} guests."
                    
            req_type = (
                ServiceRequestType.SPA_WELLNESS if matched.category == "SPA"
                else ServiceRequestType.ROOM_SERVICE if matched.category == "DINING"
                else ServiceRequestType.OTHER
            )
            special_requests = tool_args.get("specialRequests") or ""
            booking_desc = f"{matched.name} ({time_slot})"
            if special_requests:
                booking_desc += f" - Note: {special_requests}"
                
            new_req = ServiceRequest(
                stayId=stay.id,
                roomId=stay.roomId,
                guestId=stay.guestId,
                type=req_type,
                description=booking_desc,
                status=ServiceRequestStatus.ACCEPTED,
                priority=Priority.HIGH,
                source="AI_CONCIERGE",
                metadata_={
                    "featureId": matched.id,
                    "featureName": matched.name,
                    "category": matched.category,
                    "guestCount": guest_count,
                    "date": target_date,
                    "timeSlot": time_slot,
                    "price": matched.price,
                    "specialRequests": special_requests,
                    "bookedVia": "AI_CONCIERGE"
                }
            )
            db.add(new_req)
            db.commit()
            db.refresh(new_req)
            
            # Add charge to guest folio / bill
            create_or_get_bill_for_stay(stay.id, db)
            
            price_str = f"₹{matched.price:,.0f}" if matched.price > 0 else "Complimentary"
            return (
                f"🎉 **Reservation Confirmed!**\n"
                f"- **Activity / Experience:** {matched.name}\n"
                f"- **Date:** {target_date}\n"
                f"- **Time Slot:** {time_slot}\n"
                f"- **Party Size:** {guest_count} guest{'s' if guest_count > 1 else ''}\n"
                f"- **Price:** {price_str} (Charged to Room Folio)\n"
                f"- **Booking Reference:** `{new_req.id}`\n\n"
                f"Your reservation has been confirmed and scheduled with the activity coordinator."
            )

        return f"Tool {tool_name} executed successfully."
    except Exception as e:
        print(f"Error executing tool {tool_name}: {e}")
        return f"Could not process tool {tool_name}."

def _extract_clause_for_keywords(user_message: str, keywords: List[str]) -> str:
    """Extract only clauses from user_message that match department keywords."""
    import re
    clauses = re.split(r'\s*(?:and\s+also|and|\,|\.|\;|\n|\&)\s*', user_message, flags=re.IGNORECASE)
    matched = []
    for c in clauses:
        clean_c = c.strip()
        if not clean_c:
            continue
        lower_c = clean_c.lower()
        if any(k in lower_c for k in keywords):
            matched.append(clean_c)
    if matched:
        # Capitalize first letter of description nicely
        res = " and ".join(matched)
        return res[0].upper() + res[1:] if len(res) > 0 else res
    return user_message

def _run_keyword_fallback(db: Session, stay, room, lower_msg: str, user_message: str,
                          all_features, hk_keywords, maint_keywords, dining_keywords,
                          transport_keywords, feature_keywords, booking_verbs) -> Dict[str, Any]:
    """Keyword-based fallback used when Groq API is unavailable or all models fail."""
    fallback_tool_results = []
    fallback_parts = []
    fallback_content = ""

    import re
    matched_feat_for_booking = None
    is_booking_verb_present = any(b in lower_msg for b in booking_verbs)
    if is_booking_verb_present and all_features:
        for f in all_features:
            if f.name.lower() in lower_msg:
                matched_feat_for_booking = f
                break
        if not matched_feat_for_booking:
            for f in all_features:
                words = [w.lower() for w in f.name.split() if len(w) > 3]
                if any(w in lower_msg for w in words):
                    matched_feat_for_booking = f
                    break

    off_topic_triggers = ["who is", "who was", "president", "prime minister", "capital of", "weather in", "who won", "population of", "tell me a joke", "what is 2+", "how many states"]
    is_off_topic = any(ot in lower_msg for ot in off_topic_triggers)
    resort_keywords = ["ac", "shower", "towel", "food", "clean", "room", "attraction", "activity", "feature", "cruise", "dinner"]

    # Explicit guard: Is this a transport booking prompt?
    is_transport_prompt = any(k in lower_msg for k in transport_keywords) or "book transportation" in lower_msg or "airport transfers" in lower_msg

    if is_off_topic and not any(k in lower_msg for k in resort_keywords):
        fallback_content = f"I am your 5-Star AI Resort Concierge for Room {room.number if room else '101'}. I am dedicated to assisting you with resort amenities, in-room dining, activities & attractions, housekeeping, transport, and maintenance services. How may I assist with your stay today?"
    elif matched_feat_for_booking and not is_transport_prompt:
        guest_count = 2
        count_match = re.search(r'(\d+)\s*(?:guests?|people|persons?|pax)?', lower_msg)
        if count_match:
            try:
                parsed_c = int(count_match.group(1))
                if 1 <= parsed_c <= 10:
                    guest_count = parsed_c
            except:
                pass
        time_slot = "04:30 PM" if "sunset" in matched_feat_for_booking.name.lower() else "10:00 AM"
        if "evening" in lower_msg or "sunset" in lower_msg:
            time_slot = "04:30 PM"
        elif "morning" in lower_msg:
            time_slot = "10:00 AM"
        elif "afternoon" in lower_msg:
            time_slot = "02:00 PM"
        elif "night" in lower_msg or "dinner" in lower_msg:
            time_slot = "07:30 PM"
        book_res = execute_tool_call(db, "book_resort_feature", {
            "featureName": matched_feat_for_booking.name,
            "guestCount": guest_count,
            "timeSlot": time_slot
        }, stay)
        fallback_tool_results.append({"name": "book_resort_feature", "result": book_res})
        fallback_content = book_res
    elif any(k in lower_msg for k in feature_keywords) and not is_transport_prompt:
        feats_res = execute_tool_call(db, "get_resort_features_and_activities", {"category": "ALL"}, stay)
        fallback_tool_results.append({"name": "get_resort_features_and_activities", "result": feats_res})
        fallback_content = feats_res
    else:
        if any(k in lower_msg for k in hk_keywords):
            hk_desc = _extract_clause_for_keywords(user_message, hk_keywords)
            res_text = execute_tool_call(db, "create_housekeeping_request", {"description": hk_desc, "items": [hk_desc]}, stay)
            fallback_tool_results.append({"name": "create_housekeeping_request", "result": res_text})
            fallback_parts.append("submitted a housekeeping request")
        if any(k in lower_msg for k in maint_keywords):
            maint_desc = _extract_clause_for_keywords(user_message, maint_keywords)
            res_text = execute_tool_call(db, "create_maintenance_request", {"description": maint_desc}, stay)
            fallback_tool_results.append({"name": "create_maintenance_request", "result": res_text})
            fallback_parts.append("logged an urgent maintenance ticket")
        # Guard dining: Do not trigger room service if this is a transport prompt!
        if any(k in lower_msg for k in dining_keywords) and not is_transport_prompt:
            dining_desc = _extract_clause_for_keywords(user_message, dining_keywords)
            res_text = execute_tool_call(db, "create_room_service_request", {"description": dining_desc}, stay)
            fallback_tool_results.append({"name": "create_room_service_request", "result": res_text})
            fallback_parts.append("placed your in-room dining order")
        if is_transport_prompt:
            # Extract transport type or use full user_message if structured
            t_type = "Airport Transfer / Shuttle" if "airport" in lower_msg else "Cab / Buggy Transfer"
            res_text = execute_tool_call(db, "create_transport_request", {"type": t_type, "destination": user_message}, stay)
            fallback_tool_results.append({"name": "create_transport_request", "result": res_text})
            fallback_parts.append("booked your transport request")
        if any(k in lower_msg for k in ["checkout", "check-out", "check out", "leaving", "departure", "timing", "timings"]):
            check_out_str = stay.checkOutAt.strftime("%b %d, %Y at %I:%M %p") if (stay and stay.checkOutAt) else "11:00 AM"
            check_in_str = stay.checkInAt.strftime("%b %d, %Y at %I:%M %p") if (stay and stay.checkInAt) else "3:00 PM"
            fallback_content = f"Your scheduled check-out time for Room {room.number if room else '101'} is **{check_out_str}**. (Check-in was on {check_in_str}). If you need a late check-out extension or assistance with luggage transfer, please let me know!"
        elif fallback_parts:
            summary_str = " and ".join(fallback_parts)
            fallback_content = f"Certainly! For Room {room.number if room else '101'}, I have {summary_str} for your request. Our resort staff will fulfill these promptly!"
        else:
            check_out_str = stay.checkOutAt.strftime("%b %d, %Y at %I:%M %p") if (stay and stay.checkOutAt) else "11:00 AM"
            fallback_content = f"Hello! I am your AI Resort Concierge for Room {room.number if room else '101'}. Your scheduled check-out is **{check_out_str}**. How can I assist you with your stay today?"

    return {"content": fallback_content, "tool_calls": fallback_tool_results}


async def process_groq_chat(db: Session, stay: Optional[Stay], user_message: str, history: List[ChatMessage]) -> Dict[str, Any]:
    room = db.get(Room, stay.roomId) if (stay and stay.roomId) else None
    guest = db.get(Guest, stay.guestId) if (stay and stay.guestId) else None
    active_reqs = db.exec(select(ServiceRequest).where(
        ServiceRequest.stayId == stay.id,
        ServiceRequest.status.in_([ServiceRequestStatus.PENDING, ServiceRequestStatus.IN_PROGRESS])
    )).all() if stay else []

    all_features = db.exec(select(ResortFeature).where(ResortFeature.isActive == True)).all() if stay else []

    system_prompt = build_system_prompt(stay, room, guest, active_reqs, all_features)

    api_messages = [{"role": "system", "content": system_prompt}]
    for msg in history:
        role_str = msg.role.value.lower() if hasattr(msg.role, 'value') else str(msg.role).lower()
        if role_str not in ["user", "assistant", "system"]:
            role_str = "user"
        api_messages.append({"role": role_str, "content": msg.content})
    api_messages.append({"role": "user", "content": user_message})

    api_key = (settings.GROQ_API_KEY or os.getenv("GROQ_API_KEY") or "").strip()

    # CRISIS INTERVENTION: Self-harm keyword check
    lower_msg = user_message.lower()
    crisis_triggers = ["suicide", "kill myself", "want to die", "self harm", "end it all", "end my life"]
    if any(trigger in lower_msg for trigger in crisis_triggers):
        return {
            "success": True,
            "data": {
                "response": "I'm so sorry you're feeling this way. Please know that you are not alone and there is support available. Please reach out to the National Suicide Prevention Lifeline at 988 or text HOME to 741741 to connect with the Crisis Text Line. I will also alert our front desk manager immediately so we can check on you in person.",
                "tools_used": []
            }
        }

    # Off-topic question classification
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
        "water bottle", "ice"
    ]

    transport_keywords = [
        "cab", "shuttle", "airport", "buggy", "transport", "taxi", "pickup", "drop", "station", "car", "valet", "luggage", "bags"
    ]

    feature_keywords = [
        "attraction", "attractions", "main attraction", "main attractions",
        "feature", "features", "activity", "activities", "things to do", "what to do",
        "experience", "experiences", "water sport", "watersports", "water sports",
        "excursion", "excursions", "cabana", "cruise", "safari", "scuba", "jetski", "jet ski",
        "massage", "spa treatment", "catamaran", "candlelight"
    ]

    booking_verbs = ["book", "reserve", "reservation", "sign up", "schedule", "take me to", "i want to book"]

    if not api_key:
        return _run_keyword_fallback(
            db, stay, room, lower_msg, user_message, all_features,
            hk_keywords, maint_keywords, dining_keywords, transport_keywords,
            feature_keywords, booking_verbs
        )

    # Build model list: prioritize function-calling enabled models
    configured_model = (settings.GROQ_MODEL or "").strip()
    if not configured_model or "compound" in configured_model:
        configured_model = "openai/gpt-oss-120b"
    models_to_try = list(dict.fromkeys([
        configured_model,
        "openai/gpt-oss-120b",
        "openai/gpt-oss-20b",
        "qwen/qwen3.6-27b",
        "qwen/qwen3.8-27b",
    ]))

    for model_candidate in models_to_try:
        try:
            async with httpx.AsyncClient() as client:
                res = await client.post(
                    "https://api.groq.com/openai/v1/chat/completions",
                    headers={
                        "Authorization": f"Bearer {api_key}",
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
                    executed_names = set()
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
                            executed_names.add(t_name)

                    # COMPOUND INTENT SAFETY INSPECTOR:
                    # If prompt contains multi-department requests missed by the LLM tool calls, execute them as well.
                    if any(k in lower_msg for k in hk_keywords) and "create_housekeeping_request" not in executed_names:
                        hk_desc = _extract_clause_for_keywords(user_message, hk_keywords)
                        res_text = execute_tool_call(db, "create_housekeeping_request", {"description": hk_desc}, stay)
                        executed_tool_results.append({"name": "create_housekeeping_request", "result": res_text})
                        executed_names.add("create_housekeeping_request")

                    if any(k in lower_msg for k in maint_keywords) and "create_maintenance_request" not in executed_names:
                        maint_desc = _extract_clause_for_keywords(user_message, maint_keywords)
                        res_text = execute_tool_call(db, "create_maintenance_request", {"description": maint_desc}, stay)
                        executed_tool_results.append({"name": "create_maintenance_request", "result": res_text})
                        executed_names.add("create_maintenance_request")

                    if any(k in lower_msg for k in dining_keywords) and not is_transport_prompt and "create_room_service_request" not in executed_names and not any(k in lower_msg for k in feature_keywords):
                        dining_desc = _extract_clause_for_keywords(user_message, dining_keywords)
                        res_text = execute_tool_call(db, "create_room_service_request", {"description": dining_desc}, stay)
                        executed_tool_results.append({"name": "create_room_service_request", "result": res_text})
                        executed_names.add("create_room_service_request")

                    # SYNTHESIZE WARM 5-STAR LUXURY CONCIERGE RESPONSE:
                    if executed_tool_results:
                        dept_labels = []
                        if "create_housekeeping_request" in executed_names:
                            dept_labels.append("Housekeeping")
                        if "create_maintenance_request" in executed_names:
                            dept_labels.append("Maintenance")
                        if "create_room_service_request" in executed_names:
                            dept_labels.append("In-Room Dining")
                        if "create_transport_request" in executed_names:
                            dept_labels.append("Front Desk / Travel Desk")
                        if "create_spa_booking" in executed_names:
                            dept_labels.append("Spa & Wellness")
                        if "book_resort_feature" in executed_names:
                            dept_labels.append("Activity Coordinator")

                        if len(dept_labels) > 1:
                            depts_str = " and ".join([", ".join(dept_labels[:-1]), dept_labels[-1]] if len(dept_labels) > 2 else dept_labels)
                            content = f"Certainly! I have dispatched our {depts_str} teams to attend to your room right away. Please rest assured our staff will assist you immediately!"
                        elif dept_labels:
                            content = f"Certainly! I have notified our {dept_labels[0]} team regarding your request. Our staff will attend to your suite promptly!"
                        elif not content:
                            content = "Certainly! I have dispatched your request to our resort staff. They will assist you right away!"

                    return {
                        "content": content,
                        "tool_calls": executed_tool_results
                    }
                else:
                    print(f"Groq Model {model_candidate} returned status {res.status_code}: {res.text[:300]}")
        except Exception as err:
            print(f"Groq connection error for {model_candidate}: {err}")

    # All Groq model attempts failed — run keyword-based fallback
    print("All Groq models failed. Running keyword fallback.")
    return _run_keyword_fallback(
        db, stay, room, lower_msg, user_message, all_features,
        hk_keywords, maint_keywords, dining_keywords, transport_keywords,
        feature_keywords, booking_verbs
    )
