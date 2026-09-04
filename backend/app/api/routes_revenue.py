from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session
from pydantic import BaseModel
from typing import Optional

from app.database import get_db
from app.ai.revenue_engine import (
    generate_revenue_intelligence,
    apply_dynamic_rates,
    retrain_revenue_model
)

router = APIRouter()

@router.get("")
async def get_revenue_intelligence(db: Session = Depends(get_db)):
    intel = generate_revenue_intelligence(db)
    return {
        "success": True,
        "data": intel
    }

class ApplyRatesRequest(BaseModel):
    targetDate: Optional[str] = None

@router.post("/apply")
async def apply_rates(req: Optional[ApplyRatesRequest] = None, db: Session = Depends(get_db)):
    target_date = req.targetDate if req else None
    result = apply_dynamic_rates(db, target_date)
    return {
        "success": True,
        "data": result
    }

@router.post("/retrain")
async def retrain_model(db: Session = Depends(get_db)):
    result = retrain_revenue_model(db)
    return result
