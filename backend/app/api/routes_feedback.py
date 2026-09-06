from typing import Dict, Any, List
from fastapi import APIRouter, Depends, Query
from sqlmodel import Session, select, func
from app.database import get_db
from app.models import GuestFeedback

router = APIRouter()


@router.get("/analytics")
def get_feedback_analytics(session: Session = Depends(get_db)):
    """
    Returns live calculated customer-friendly score (CSAT), NPS metric,
    staff hospitality ratings, room score, dining score, sentiment pulse,
    and recent feedback entries directly from Neon DB (PostgreSQL).
    """
    feedbacks = session.exec(select(GuestFeedback).order_by(GuestFeedback.createdAt.desc())).all()

    total_submissions = len(feedbacks)

    if total_submissions == 0:
        return {
            "success": True,
            "data": {
                "stats": {
                    "totalSubmissions": 0,
                    "csatScore": 0.0,
                    "npsScore": 0,
                    "promotersCount": 0,
                    "passivesCount": 0,
                    "detractorsCount": 0,
                    "promotersPct": 0.0,
                    "staffScoreAvg": 0.0,
                    "roomScoreAvg": 0.0,
                    "foodScoreAvg": 0.0,
                    "overallRatingAvg": 0.0,
                    "positiveCount": 0,
                    "neutralCount": 0,
                    "negativeCount": 0,
                },
                "feedbacks": []
            }
        }

    total_csat = sum(f.sentimentScore or 80.0 for f in feedbacks)
    csat_avg = round(total_csat / total_submissions, 1)

    staff_avg = round(sum(f.staffScore or 5 for f in feedbacks) / total_submissions, 1)
    room_avg = round(sum(f.roomScore or 5 for f in feedbacks) / total_submissions, 1)
    food_avg = round(sum(f.foodScore or 5 for f in feedbacks) / total_submissions, 1)
    overall_avg = round(sum(f.overallRating or 5.0 for f in feedbacks) / total_submissions, 1)

    # Calculate Net Promoter Score (NPS)
    # Promoters = 9-10, Passives = 7-8, Detractors = 0-6
    promoters = sum(1 for f in feedbacks if (f.npsScore or 10) >= 9)
    passives = sum(1 for f in feedbacks if 7 <= (f.npsScore or 10) <= 8)
    detractors = sum(1 for f in feedbacks if (f.npsScore or 10) <= 6)

    promoters_pct = (promoters / total_submissions) * 100.0
    detractors_pct = (detractors / total_submissions) * 100.0
    nps_score = round(promoters_pct - detractors_pct)

    pos_count = sum(1 for f in feedbacks if f.sentimentLabel == "POSITIVE")
    neu_count = sum(1 for f in feedbacks if f.sentimentLabel == "NEUTRAL")
    neg_count = sum(1 for f in feedbacks if f.sentimentLabel == "NEGATIVE")

    return {
        "success": True,
        "data": {
            "stats": {
                "totalSubmissions": total_submissions,
                "csatScore": csat_avg,
                "npsScore": nps_score,
                "promotersCount": promoters,
                "passivesCount": passives,
                "detractorsCount": detractors,
                "promotersPct": round(promoters_pct, 1),
                "staffScoreAvg": staff_avg,
                "roomScoreAvg": room_avg,
                "foodScoreAvg": food_avg,
                "overallRatingAvg": overall_avg,
                "positiveCount": pos_count,
                "neutralCount": neu_count,
                "negativeCount": neg_count,
            },
            "feedbacks": feedbacks[:50]
        }
    }


@router.get("/list")
def get_feedback_list(
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    session: Session = Depends(get_db)
):
    """Paginated list of guest feedback submissions."""
    feedbacks = session.exec(
        select(GuestFeedback)
        .order_by(GuestFeedback.createdAt.desc())
        .offset(offset)
        .limit(limit)
    ).all()

    return {
        "success": True,
        "count": len(feedbacks),
        "data": feedbacks
    }
