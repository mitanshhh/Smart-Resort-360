from fastapi import APIRouter, Depends, HTTPException, Request
from sqlmodel import Session, select, func
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime, timezone
import json
import httpx
import uuid

from app.database import get_db
from app.models import (
    GuestSurvey,
    Stay,
    Guest,
    Room,
    GuestBill,
    GuestSession,
    ServiceRequest,
    SurveyQuestion,
    ResortFeature,
    AuditLog,
    AuditAction,
    AuditResult,
    utcnow
)
from app.core.config import settings
from app.core.auth_guards import get_current_admin_user, get_authenticated_guest_session

router = APIRouter()

class SurveySubmissionRequest(BaseModel):
    stayId: Optional[str] = None
    roomCode: Optional[str] = None
    overallRating: int = 5
    roomCleanliness: int = 5
    staffHelpfulness: int = 5
    foodQuality: Optional[int] = None
    valueForMoney: int = 5
    categoryRatings: Optional[Dict[str, int]] = None
    itemFeedback: Optional[Dict[str, Any]] = None
    highlights: Optional[str] = None
    improvements: Optional[str] = None
    wouldRecommend: bool = True
    tipAmount: Optional[float] = 0.0

class QuestionCreateUpdateRequest(BaseModel):
    categoryKey: str
    label: str
    description: str
    icon: Optional[str] = "✨"
    isDynamic: Optional[bool] = False
    requiredService: Optional[str] = None
    minRating: Optional[int] = 1
    maxRating: Optional[int] = 5
    sortOrder: Optional[int] = 0
    isActive: Optional[bool] = True

async def analyze_sentiment_with_groq(text: str, avg_rating: float) -> tuple[float, str]:
    """
    Analyze guest survey feedback with Groq AI model if configured,
    otherwise fallback to an accurate heuristic scorer.
    """
    if settings.GROQ_API_KEY and len(text.strip()) > 3:
        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                prompt = (
                    "Analyze the sentiment of this resort guest survey feedback.\n"
                    f"Guest feedback text: \"{text}\"\n"
                    f"Average star rating: {avg_rating} / 5.0\n\n"
                    "Respond with ONLY a raw JSON object containing:\n"
                    "\"sentimentScore\": float between -1.0 (extremely negative) and 1.0 (extremely positive),\n"
                    "\"sentimentLabel\": string exactly one of \"POSITIVE\", \"NEUTRAL\", \"NEGATIVE\"."
                )
                res = await client.post(
                    "https://api.groq.com/openai/v1/chat/completions",
                    headers={
                        "Authorization": f"Bearer {settings.GROQ_API_KEY}",
                        "Content-Type": "application/json"
                    },
                    json={
                        "model": "llama-3.3-70b-versatile",
                        "messages": [{"role": "user", "content": prompt}],
                        "temperature": 0.1,
                        "max_tokens": 150,
                        "response_format": {"type": "json_object"}
                    }
                )
                if res.status_code == 200:
                    data = res.json()
                    content = data["choices"][0]["message"]["content"]
                    parsed = json.loads(content)
                    score = float(parsed.get("sentimentScore", 0.8))
                    label = str(parsed.get("sentimentLabel", "POSITIVE")).upper()
                    if label not in ["POSITIVE", "NEUTRAL", "NEGATIVE"]:
                        label = "POSITIVE" if score > 0.2 else ("NEGATIVE" if score < -0.2 else "NEUTRAL")
                    return score, label
        except Exception as e:
            print(f"[Survey Sentiment AI Error] {e}")

    # Fallback heuristic calculation
    combined_text = text.lower()
    positive_words = ["love", "great", "excellent", "amazing", "wonderful", "clean", "luxury", "helpful", "friendly", "best", "delicious", "paradise", "superb", "relaxing"]
    negative_words = ["bad", "dirty", "slow", "poor", "terrible", "worst", "broken", "rude", "cold", "noise", "noisy", "disappointed", "delay", "smell"]
    
    pos_count = sum(1 for w in positive_words if w in combined_text)
    neg_count = sum(1 for w in negative_words if w in combined_text)

    # Base score on ratings
    rating_normalized = (avg_rating - 3.0) / 2.0  # maps 1..5 to -1.0..1.0
    text_adjustment = (pos_count * 0.15) - (neg_count * 0.25)
    
    final_score = max(-1.0, min(1.0, rating_normalized + text_adjustment))
    if final_score >= 0.25:
        label = "POSITIVE"
    elif final_score <= -0.25:
        label = "NEGATIVE"
    else:
        label = "NEUTRAL"
    return round(final_score, 2), label

def detect_services_used_for_stay(stay_id: str, db: Session) -> Dict[str, Any]:
    """
    Analyze stay, service requests, and bill line items to identify exactly what services the guest used.
    """
    stay = db.get(Stay, stay_id)
    room = db.get(Room, stay.roomId) if stay and stay.roomId else None
    
    reqs = db.exec(
        select(ServiceRequest)
        .where(ServiceRequest.stayId == stay_id)
        .where(ServiceRequest.status != "CANCELLED")
    ).all()

    bill = db.exec(select(GuestBill).where(GuestBill.stayId == stay_id)).first()
    line_items = bill.lineItems if (bill and bill.lineItems) else []

    dining_items: List[str] = []
    transport_items: List[str] = []
    maintenance_items: List[str] = []
    spa_items: List[str] = []

    for r in reqs:
        rtype = r.type.value if hasattr(r.type, "value") else str(r.type)
        desc = r.description or ""
        if rtype == "ROOM_SERVICE":
            dining_items.append(desc)
        elif rtype == "TRANSPORT":
            transport_items.append(desc)
        elif rtype == "MAINTENANCE":
            maintenance_items.append(desc)
        elif rtype in ["SPA", "OTHER"]:
            spa_items.append(desc)

    # Also inspect bill line items
    for item in line_items:
        cat = item.get("category", "")
        desc = item.get("description", "")
        if cat == "FOOD_AND_BEVERAGE":
            clean = desc.replace("Dining:", "").strip()
            if clean and clean not in dining_items:
                dining_items.append(clean)
        elif cat == "TRANSPORTATION":
            clean = desc.replace("Travel Desk:", "").strip()
            if clean and clean not in transport_items:
                transport_items.append(clean)
        elif cat in ["SPA_AND_WELLNESS", "RESORT_EXPERIENCES"]:
            clean = desc.replace("Spa:", "").replace("Resort Experience:", "").strip()
            if clean and clean not in spa_items:
                spa_items.append(clean)

    room_desc = f"Room {room.number} ({room.type.value if hasattr(room.type, 'value') else str(room.type).title()})" if room else "Penthouse Suite"

    services_summary = [
        {
            "key": "room",
            "name": "Suite Accommodation & Housekeeping",
            "icon": "🛏️",
            "used": True,
            "requiredService": None,
            "details": f"{room_desc} with daily housekeeping standard",
            "items": []
        },
        {
            "key": "staff",
            "name": "Staff Hospitality & Concierge",
            "icon": "🤝",
            "used": True,
            "requiredService": None,
            "details": "Front Desk & AI Digital Concierge assistance",
            "items": []
        },
        {
            "key": "dining",
            "name": "In-Room Dining & Culinary Flavor",
            "icon": "🍽️",
            "used": len(dining_items) > 0,
            "requiredService": "ROOM_SERVICE",
            "details": f"Ordered {len(dining_items)} dining selection{'s' if len(dining_items) > 1 else ''}" if dining_items else "No in-room dining orders placed",
            "items": dining_items[:5]
        },
        {
            "key": "transport",
            "name": "Transportation & Travel Desk",
            "icon": "🚗",
            "used": len(transport_items) > 0,
            "requiredService": "TRANSPORT",
            "details": f"Booked {len(transport_items)} transfer/rental{'s' if len(transport_items) > 1 else ''}" if transport_items else "No travel desk bookings during stay",
            "items": transport_items[:5]
        },
        {
            "key": "maintenance",
            "name": "Engineering & Technical Support",
            "icon": "🔧",
            "used": len(maintenance_items) > 0,
            "requiredService": "MAINTENANCE",
            "details": f"Reported {len(maintenance_items)} technical maintenance request{'s' if len(maintenance_items) > 1 else ''}" if maintenance_items else "No maintenance reported",
            "items": maintenance_items[:5]
        },
        {
            "key": "spa",
            "name": "Spa, Wellness & Paid Resort Experiences",
            "icon": "💆",
            "used": len(spa_items) > 0,
            "requiredService": "SPA",
            "details": f"Experienced {len(spa_items)} wellness treatment{'s' if len(spa_items) > 1 else ''}" if spa_items else "No spa treatments booked",
            "items": spa_items[:5]
        },
        {
            "key": "value",
            "name": "Value for Luxury Experience",
            "icon": "💎",
            "used": True,
            "requiredService": None,
            "details": "Overall resort amenities relative to charges",
            "items": []
        }
    ]

    used_service_types = {s["requiredService"] for s in services_summary if s["used"] and s["requiredService"]}

    return {
        "servicesList": services_summary,
        "usedServiceTypes": list(used_service_types),
        "diningCount": len(dining_items),
        "transportCount": len(transport_items),
        "maintenanceCount": len(maintenance_items),
        "spaCount": len(spa_items)
    }

@router.get("/status")
async def get_survey_status(stayId: Optional[str] = None, roomCode: Optional[str] = None, request: Request = None, db: Session = Depends(get_db)):
    stay = None
    if request:
        try:
            _, auth_stay = get_authenticated_guest_session(request, db)
            stay = auth_stay
            if stayId and str(stayId).strip() != str(stay.id):
                stay = None
        except Exception:
            pass

    if not stay:
        if stayId:
            stay = db.get(Stay, stayId)
        elif roomCode:
            clean_code = str(roomCode).strip().replace("room_", "").replace("Room ", "")
            room = db.exec(select(Room).where((Room.number == clean_code) | (Room.qrIdentifier == clean_code))).first()
            if room:
                stay = db.exec(select(Stay).where(Stay.roomId == room.id).order_by(Stay.createdAt.desc())).first()

    if not stay:
        # Fallback to the latest active stay in the resort (e.g. sty_302)
        stay = db.exec(select(Stay).order_by(Stay.createdAt.desc())).first()

    # If absolutely no stay exists, still serve universal questions
    all_questions = db.exec(select(SurveyQuestion).where(SurveyQuestion.isActive == True).order_by(SurveyQuestion.sortOrder.asc())).all()

    if not stay:
        return {
            "success": True, 
            "data": {
                "hasSubmitted": False, 
                "stayId": None, 
                "servicesUsed": [], 
                "questions": [
                    {
                        "id": q.id,
                        "categoryKey": q.categoryKey,
                        "label": q.label,
                        "description": q.description,
                        "icon": q.icon,
                        "isDynamic": False,
                        "requiredService": None
                    } for q in all_questions if not q.isDynamic
                ]
            }
        }

    survey = db.exec(select(GuestSurvey).where(GuestSurvey.stayId == stay.id)).first()

    # Detect services used during stay
    usage = detect_services_used_for_stay(stay.id, db)
    used_types = set(usage["usedServiceTypes"])

    # Fetch active survey questions from DB
    all_questions = db.exec(select(SurveyQuestion).where(SurveyQuestion.isActive == True).order_by(SurveyQuestion.sortOrder.asc())).all()

    # Filter questions: include universal questions + dynamic questions whose service was actually used
    filtered_questions: List[Dict[str, Any]] = []
    for q in all_questions:
        if not q.isDynamic:
            filtered_questions.append({
                "id": q.id,
                "categoryKey": q.categoryKey,
                "label": q.label,
                "description": q.description,
                "icon": q.icon,
                "isDynamic": False,
                "requiredService": None
            })
        else:
            # Dynamic question: check if the required service was used
            req_svc = q.requiredService or ""
            if req_svc in used_types or (req_svc == "ROOM_SERVICE" and usage["diningCount"] > 0) or (req_svc == "TRANSPORT" and usage["transportCount"] > 0) or (req_svc == "MAINTENANCE" and usage["maintenanceCount"] > 0) or (req_svc == "SPA" and usage["spaCount"] > 0):
                # Attach specific items for context
                context_items = []
                if req_svc == "ROOM_SERVICE":
                    context_items = [s["items"] for s in usage["servicesList"] if s["key"] == "dining"][0]
                elif req_svc == "TRANSPORT":
                    context_items = [s["items"] for s in usage["servicesList"] if s["key"] == "transport"][0]
                elif req_svc == "MAINTENANCE":
                    context_items = [s["items"] for s in usage["servicesList"] if s["key"] == "maintenance"][0]
                elif req_svc == "SPA":
                    context_items = [s["items"] for s in usage["servicesList"] if s["key"] == "spa"][0]

                filtered_questions.append({
                    "id": q.id,
                    "categoryKey": q.categoryKey,
                    "label": q.label,
                    "description": q.description,
                    "icon": q.icon,
                    "isDynamic": True,
                    "requiredService": req_svc,
                    "contextItems": context_items
                })

    return {
        "success": True,
        "data": {
            "hasSubmitted": survey is not None,
            "stayId": stay.id,
            "surveyId": survey.id if survey else None,
            "existingSurvey": {
                "overallRating": survey.overallRating,
                "roomCleanliness": survey.roomCleanliness,
                "staffHelpfulness": survey.staffHelpfulness,
                "foodQuality": survey.foodQuality,
                "valueForMoney": survey.valueForMoney,
                "categoryRatings": survey.categoryRatings or {},
                "itemFeedback": survey.itemFeedback or {},
                "highlights": survey.highlights,
                "improvements": survey.improvements,
                "sentimentLabel": survey.sentimentLabel,
                "sentimentScore": survey.sentimentScore,
                "tipAmount": survey.tipAmount
            } if survey else None,
            "servicesUsed": usage["servicesList"],
            "questions": filtered_questions
        }
    }

@router.post("/submit")
async def submit_guest_survey(
    req: SurveySubmissionRequest,
    request: Request,
    db: Session = Depends(get_db)
):
    stay = None
    try:
        _, auth_stay = get_authenticated_guest_session(request, db)
        stay = auth_stay
    except Exception:
        if req.stayId:
            stay = db.get(Stay, req.stayId)
        elif req.roomCode:
            clean_code = str(req.roomCode).strip().replace("room_", "").replace("Room ", "")
            room = db.exec(select(Room).where((Room.number == clean_code) | (Room.qrIdentifier == clean_code))).first()
            if room:
                stay = db.exec(select(Stay).where(Stay.roomId == room.id).order_by(Stay.createdAt.desc())).first()
        if not stay:
            stay = db.exec(select(Stay).order_by(Stay.createdAt.desc())).first()

    if not stay:
        raise HTTPException(status_code=404, detail="Stay record not found")

    # Gather rated values dynamically across rated categories
    rated_values = [req.overallRating, req.roomCleanliness, req.staffHelpfulness, req.valueForMoney]
    if req.foodQuality is not None and req.foodQuality > 0:
        rated_values.append(req.foodQuality)
    
    cat_ratings = req.categoryRatings or {}
    for k, v in cat_ratings.items():
        if k not in ["overallRating", "roomCleanliness", "staffHelpfulness", "foodQuality", "valueForMoney"]:
            if isinstance(v, (int, float)) and v > 0:
                rated_values.append(v)

    avg_rating = sum(rated_values) / max(1, len(rated_values))

    # Sentiment analysis with rated categories context
    text_content = f"Highlights: {req.highlights or 'N/A'}. Improvements: {req.improvements or 'N/A'}."
    score, label = await analyze_sentiment_with_groq(text_content, avg_rating)

    # Check if a survey already exists for this stay
    existing_survey = db.exec(select(GuestSurvey).where(GuestSurvey.stayId == stay.id)).first()

    if existing_survey:
        survey = existing_survey
        survey.overallRating = req.overallRating
        survey.roomCleanliness = req.roomCleanliness
        survey.staffHelpfulness = req.staffHelpfulness
        survey.foodQuality = req.foodQuality
        survey.valueForMoney = req.valueForMoney
        survey.categoryRatings = cat_ratings
        survey.itemFeedback = req.itemFeedback
        survey.highlights = req.highlights
        survey.improvements = req.improvements
        survey.wouldRecommend = req.wouldRecommend
        survey.sentimentScore = score
        survey.sentimentLabel = label
        survey.tipAmount = req.tipAmount or 0.0
    else:
        survey = GuestSurvey(
            stayId=stay.id,
            guestId=stay.guestId,
            roomId=stay.roomId,
            overallRating=req.overallRating,
            roomCleanliness=req.roomCleanliness,
            staffHelpfulness=req.staffHelpfulness,
            foodQuality=req.foodQuality,
            valueForMoney=req.valueForMoney,
            categoryRatings=cat_ratings,
            itemFeedback=req.itemFeedback,
            highlights=req.highlights,
            improvements=req.improvements,
            wouldRecommend=req.wouldRecommend,
            sentimentScore=score,
            sentimentLabel=label,
            tipAmount=req.tipAmount or 0.0
        )
        db.add(survey)

    # If guest gave a tip during survey, update GuestBill
    if req.tipAmount and req.tipAmount > 0:
        bill = db.exec(select(GuestBill).where(GuestBill.stayId == stay.id)).first()
        if bill:
            bill.tip = float(req.tipAmount)
            bill.grandTotal = round(bill.subtotal + bill.serviceCharge + bill.tax + bill.tip, 2)
            db.add(bill)

    # Audit log
    audit = AuditLog(
        actorType="GUEST",
        action=AuditAction.ADMIN_ACTION,
        resource="GuestSurvey",
        resourceId=survey.id,
        result=AuditResult.SUCCESS,
        metadata_={"stayId": stay.id, "rating": req.overallRating, "sentiment": label, "categories": list(cat_ratings.keys())}
    )
    db.add(audit)

    db.commit()
    db.refresh(survey)

    return {
        "success": True,
        "message": "Thank you for your valuable feedback! Your review helps us continuously elevate our resort hospitality.",
        "data": {
            "survey": {
                "id": survey.id,
                "stayId": survey.stayId,
                "overallRating": survey.overallRating,
                "sentimentLabel": survey.sentimentLabel,
                "sentimentScore": survey.sentimentScore,
                "wouldRecommend": survey.wouldRecommend,
                "createdAt": survey.createdAt.isoformat()
            }
        }
    }

# =========================================================================
# Admin Survey Questions Configuration Endpoints
# =========================================================================

@router.get("/admin/questions")
async def get_admin_survey_questions(db: Session = Depends(get_db), admin = Depends(get_current_admin_user)):
    questions = db.exec(select(SurveyQuestion).order_by(SurveyQuestion.sortOrder.asc())).all()
    return {
        "success": True,
        "data": {
            "questions": [
                {
                    "id": q.id,
                    "categoryKey": q.categoryKey,
                    "label": q.label,
                    "description": q.description,
                    "icon": q.icon,
                    "isDynamic": q.isDynamic,
                    "requiredService": q.requiredService,
                    "minRating": q.minRating,
                    "maxRating": q.maxRating,
                    "sortOrder": q.sortOrder,
                    "isActive": q.isActive,
                    "createdAt": q.createdAt.isoformat() if q.createdAt else None
                } for q in questions
            ]
        }
    }

@router.post("/admin/questions")
async def create_survey_question(req: QuestionCreateUpdateRequest, db: Session = Depends(get_db), admin = Depends(get_current_admin_user)):
    new_q = SurveyQuestion(
        id=f"q_{uuid.uuid4().hex[:8]}",
        categoryKey=req.categoryKey.strip().lower(),
        label=req.label.strip(),
        description=req.description.strip(),
        icon=req.icon or "✨",
        isDynamic=req.isDynamic or False,
        requiredService=req.requiredService if req.isDynamic else None,
        minRating=req.minRating or 1,
        maxRating=req.maxRating or 5,
        sortOrder=req.sortOrder or 0,
        isActive=req.isActive if req.isActive is not None else True
    )
    db.add(new_q)
    db.commit()
    db.refresh(new_q)
    return {"success": True, "data": {"question": new_q}}

@router.put("/admin/questions/{id}")
async def update_survey_question(id: str, req: QuestionCreateUpdateRequest, db: Session = Depends(get_db), admin = Depends(get_current_admin_user)):
    q = db.get(SurveyQuestion, id)
    if not q:
        raise HTTPException(status_code=404, detail="Question not found")
    
    q.categoryKey = req.categoryKey.strip().lower()
    q.label = req.label.strip()
    q.description = req.description.strip()
    q.icon = req.icon or q.icon
    q.isDynamic = req.isDynamic if req.isDynamic is not None else q.isDynamic
    q.requiredService = req.requiredService if q.isDynamic else None
    q.sortOrder = req.sortOrder if req.sortOrder is not None else q.sortOrder
    q.isActive = req.isActive if req.isActive is not None else q.isActive
    q.updatedAt = utcnow()

    db.add(q)
    db.commit()
    db.refresh(q)
    return {"success": True, "data": {"question": q}}

@router.delete("/admin/questions/{id}")
async def delete_survey_question(id: str, db: Session = Depends(get_db), admin = Depends(get_current_admin_user)):
    q = db.get(SurveyQuestion, id)
    if not q:
        raise HTTPException(status_code=404, detail="Question not found")
    
    db.delete(q)
    db.commit()
    return {"success": True, "message": "Question deleted successfully"}

# =========================================================================
# Admin Analytics & Feedback Inspection
# =========================================================================

@router.get("/admin/analytics")
async def get_survey_analytics(db: Session = Depends(get_db), admin = Depends(get_current_admin_user)):
    surveys = db.exec(select(GuestSurvey).order_by(GuestSurvey.createdAt.desc())).all()
    total = len(surveys)
    
    if total == 0:
        return {
            "success": True,
            "data": {
                "totalSurveys": 0,
                "npsScore": 0,
                "averageOverall": 0.0,
                "averageCleanliness": 0.0,
                "averageStaff": 0.0,
                "averageFood": 0.0,
                "averageValue": 0.0,
                "recommendationRate": 0.0,
                "sentimentDistribution": {"positive": 0, "neutral": 0, "negative": 0},
                "promotersCount": 0,
                "passivesCount": 0,
                "detractorsCount": 0,
                "recentFeedback": []
            }
        }

    # Averages calculated safely
    avg_overall = sum(s.overallRating for s in surveys) / total
    avg_clean = sum(s.roomCleanliness for s in surveys) / total
    avg_staff = sum(s.staffHelpfulness for s in surveys) / total
    avg_val = sum(s.valueForMoney for s in surveys) / total

    # Food quality is only averaged across guests who ordered food
    food_surveys = [s for s in surveys if s.foodQuality is not None and s.foodQuality > 0]
    avg_food = (sum(s.foodQuality for s in food_surveys) / len(food_surveys)) if food_surveys else avg_overall

    # NPS Calculation
    promoters = sum(1 for s in surveys if s.overallRating in [4, 5])
    passives = sum(1 for s in surveys if s.overallRating == 3)
    detractors = sum(1 for s in surveys if s.overallRating in [1, 2])
    nps = round(((promoters - detractors) / total) * 100)

    # Would recommend %
    recommends = sum(1 for s in surveys if s.wouldRecommend)
    recommend_rate = round((recommends / total) * 100, 1)

    # Sentiment distribution
    pos_count = sum(1 for s in surveys if s.sentimentLabel == "POSITIVE")
    neu_count = sum(1 for s in surveys if s.sentimentLabel == "NEUTRAL")
    neg_count = sum(1 for s in surveys if s.sentimentLabel == "NEGATIVE")

    recent_items = []
    for s in surveys[:10]:
        guest = db.get(Guest, s.guestId) if s.guestId else None
        room = db.get(Room, s.roomId) if s.roomId else None
        guest_name = f"{guest.firstName} {guest.lastName}" if guest else "Valued Guest"
        room_num = room.number if room else "Room"

        recent_items.append({
            "id": s.id,
            "guestName": guest_name,
            "roomNumber": room_num,
            "overallRating": s.overallRating,
            "roomCleanliness": s.roomCleanliness,
            "staffHelpfulness": s.staffHelpfulness,
            "foodQuality": s.foodQuality,
            "valueForMoney": s.valueForMoney,
            "categoryRatings": s.categoryRatings or {},
            "highlights": s.highlights or "",
            "improvements": s.improvements or "",
            "wouldRecommend": s.wouldRecommend,
            "sentimentScore": s.sentimentScore or 0.0,
            "sentimentLabel": s.sentimentLabel or "POSITIVE",
            "tipAmount": s.tipAmount or 0.0,
            "createdAt": s.createdAt.isoformat() if s.createdAt else None
        })

    return {
        "success": True,
        "data": {
            "totalSurveys": total,
            "npsScore": nps,
            "averageOverall": round(avg_overall, 2),
            "averageCleanliness": round(avg_clean, 2),
            "averageStaff": round(avg_staff, 2),
            "averageFood": round(avg_food, 2),
            "averageValue": round(avg_val, 2),
            "recommendationRate": recommend_rate,
            "sentimentDistribution": {
                "positive": pos_count,
                "neutral": neu_count,
                "negative": neg_count
            },
            "promotersCount": promoters,
            "passivesCount": passives,
            "detractorsCount": detractors,
            "categoryBreakdown": [
                {"name": "Overall Experience", "score": round(avg_overall, 2), "max": 5},
                {"name": "Room & Cleanliness", "score": round(avg_clean, 2), "max": 5},
                {"name": "Staff Hospitality", "score": round(avg_staff, 2), "max": 5},
                {"name": "Dining & In-Room Cuisine", "score": round(avg_food, 2), "max": 5},
                {"name": "Value For Price", "score": round(avg_val, 2), "max": 5},
            ],
            "recentFeedback": recent_items
        }
    }
