import os
import hmac
import hashlib
import base64
import random
from typing import Dict, Any
from datetime import datetime, timezone
from fastapi import APIRouter, Request, HTTPException, status, Depends
from sqlmodel import Session
from app.database import get_db
from app.models import GuestFeedback
from app.ai.feedback_analyzer import FeedbackAnalyzer

router = APIRouter()

TALLY_SIGNING_SECRET = os.getenv("TALLY_SIGNING_SECRET", "")


def verify_tally_signature(body_bytes: bytes, signature_header: str) -> bool:
    """Verifies Tally-Signature HMAC SHA256 header."""
    if not TALLY_SIGNING_SECRET:
        # Graceful fallback in development or unconfigured secret environment
        return True

    if not signature_header:
        return False

    computed_digest = hmac.new(TALLY_SIGNING_SECRET.encode("utf-8"), body_bytes, hashlib.sha256).digest()
    computed_b64 = base64.b64encode(computed_digest).decode("utf-8")
    computed_hex = hmac.new(TALLY_SIGNING_SECRET.encode("utf-8"), body_bytes, hashlib.sha256).hexdigest()

    sig_clean = signature_header.strip()
    # Support t=...,v1=... format or direct base64/hex header
    if "v1=" in sig_clean:
        v1_part = sig_clean.split("v1=")[-1].split(",")[0].strip()
        return hmac.compare_digest(computed_b64, v1_part) or hmac.compare_digest(computed_hex, v1_part)

    return hmac.compare_digest(computed_b64, sig_clean) or hmac.compare_digest(computed_hex, sig_clean)


@router.post("/tally")
async def handle_tally_webhook(
    request: Request,
    session: Session = Depends(get_db)
):

    """
    HTTP POST Webhook Endpoint for Tally.
    Receives JSON payload, verifies Tally-Signature header, runs NLP analysis,
    and inserts mapped matrix ratings + NPS + customer sentiment directly into Neon DB (PostgreSQL).
    Responds within < 1 second.
    """
    body_bytes = await request.body()
    signature_header = request.headers.get("Tally-Signature") or request.headers.get("tally-signature", "")

    if TALLY_SIGNING_SECRET and not verify_tally_signature(body_bytes, signature_header):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid Tally HMAC-SHA256 signature verification failed."
        )

    try:
        payload = await request.json()
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid JSON payload: {str(e)}"
        )


    # Parse JSON payload with AI / NLP FeedbackAnalyzer
    parsed = FeedbackAnalyzer.parse_tally_payload(payload)

    submission_id = parsed.get("submissionId") or f"tally_{int(datetime.now(timezone.utc).timestamp())}"

    # Check if submission already exists (deduplication)
    existing = session.query(GuestFeedback).filter(GuestFeedback.submissionId == submission_id).first()
    if existing:
        return {
            "success": True,
            "status": "DUPLICATE",
            "message": "Submission already processed.",
            "feedbackId": existing.id
        }

    # Save to PostgreSQL / Neon DB
    feedback = GuestFeedback(
        eventId=parsed.get("eventId"),
        eventType=parsed.get("eventType"),
        formId=parsed.get("formId"),
        formName=parsed.get("formName"),
        submissionId=submission_id,
        respondentId=parsed.get("respondentId"),
        guestName=parsed.get("guestName"),
        guestEmail=parsed.get("guestEmail"),
        roomNumber=parsed.get("roomNumber"),
        staffScore=parsed.get("staffScore"),
        roomScore=parsed.get("roomScore"),
        foodScore=parsed.get("foodScore"),
        npsScore=parsed.get("npsScore"),
        overallRating=parsed.get("overallRating"),
        comments=parsed.get("comments"),
        sentimentLabel=parsed.get("sentimentLabel"),
        sentimentScore=parsed.get("sentimentScore"),
        intentTags=parsed.get("intentTags"),
        rawPayload=parsed.get("rawPayload"),
        createdAt=datetime.now(timezone.utc)
    )

    session.add(feedback)
    session.commit()
    session.refresh(feedback)

    return {
        "success": True,
        "status": "PROCESSED",
        "message": "Tally webhook submission parsed, analyzed, and stored successfully.",
        "feedbackId": feedback.id,
        "sentiment": feedback.sentimentLabel,
        "csatScore": feedback.sentimentScore
    }


@router.post("/tally/test-sample")
async def trigger_sample_tally_webhook(session: Session = Depends(get_db)):
    """
    Simulator endpoint to trigger realistic Tally webhook payloads with 1-click.
    """
    sample_guests = [
        {"name": "Ananya Sharma", "room": "Ocean Villa 104", "comment": "The concierge staff was wonderfully helpful. Oceanfront breakfast was unbelievable!", "staff": 5, "room": 5, "food": 5, "nps": 10},
        {"name": "David Miller", "room": "Suite 302", "comment": "Room clean, staff attentive. Swimming pool water temperature was a bit cool on arrival.", "staff": 4, "room": 4, "food": 4, "nps": 8},
        {"name": "Priya Patel", "room": "Deluxe Room 215", "comment": "Staff hospitality was world-class! Check-in took under 2 minutes. Best resort experience!", "staff": 5, "room": 5, "food": 5, "nps": 10},
        {"name": "Marcus Vance", "room": "Suite 501", "comment": "Housekeeping was prompt. Sunset cocktail at infinity pool bar was spectacular.", "staff": 5, "room": 4, "food": 5, "nps": 9},
        {"name": "Siddharth Verma", "room": "Villa 108", "comment": "Decent stay. Food order at beach lounge had a slight delay during peak dinner hours.", "staff": 3, "room": 4, "food": 3, "nps": 7}
    ]

    selected = random.choice(sample_guests)
    sub_id = f"test_tally_{random.randint(100000, 999999)}"

    simulated_payload = {
        "eventId": f"evt_{random.randint(1000, 9999)}",
        "eventType": "FORM_RESPONSE",
        "createdAt": datetime.now(timezone.utc).isoformat(),
        "data": {
            "responseId": sub_id,
            "submissionId": sub_id,
            "formId": "rj4oXM",
            "formName": "Smart Resort 360 - Guest Feedback Form",
            "fields": [
                {"key": "q_name", "label": "Your Name", "type": "INPUT_TEXT", "value": selected["name"]},
                {"key": "q_room", "label": "Room Number", "type": "INPUT_TEXT", "value": selected["room"]},
                {"key": "q_staff", "label": "Staff Hospitality", "type": "MATRIX", "value": selected["staff"]},
                {"key": "q_room_score", "label": "Room Quality & Comfort", "type": "MATRIX", "value": selected["room"]},
                {"key": "q_food", "label": "Dining Experience", "type": "MATRIX", "value": selected["food"]},
                {"key": "q_nps", "label": "How likely are you to recommend us? (NPS)", "type": "NPS", "value": selected["nps"]},
                {"key": "q_comments", "label": "What did you enjoy or think we could improve?", "type": "TEXTAREA", "value": selected["comment"]}
            ]
        }
    }

    parsed = FeedbackAnalyzer.parse_tally_payload(simulated_payload)

    feedback = GuestFeedback(
        eventId=parsed["eventId"],
        eventType=parsed["eventType"],
        formId=parsed["formId"],
        formName=parsed["formName"],
        submissionId=sub_id,
        guestName=parsed["guestName"],
        roomNumber=parsed["roomNumber"],
        staffScore=parsed["staffScore"],
        roomScore=parsed["roomScore"],
        foodScore=parsed["foodScore"],
        npsScore=parsed["npsScore"],
        overallRating=parsed["overallRating"],
        comments=parsed["comments"],
        sentimentLabel=parsed["sentimentLabel"],
        sentimentScore=parsed["sentimentScore"],
        intentTags=parsed["intentTags"],
        rawPayload=parsed["rawPayload"],
        createdAt=datetime.now(timezone.utc)
    )

    session.add(feedback)
    session.commit()
    session.refresh(feedback)

    return {
        "success": True,
        "message": f"Simulated Tally webhook for '{selected['name']}' created and analyzed successfully.",
        "feedback": feedback
    }
