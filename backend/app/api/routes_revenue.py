from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Response
from sqlmodel import Session
from pydantic import BaseModel
from typing import Optional

from app.database import get_db
from app.ai.revenue_engine import (
    generate_revenue_intelligence,
    apply_dynamic_rates,
    retrain_revenue_model,
    import_historical_records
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


@router.get("/template")
async def download_historical_template():
    """
    Returns downloadable sample CSV template for resort managers to populate
    historical PMS booking and occupancy data.
    """
    csv_content = (
        "date,room_type,base_price,recommended_price,occupancy_rate,demand_score\n"
        "2026-08-01,DELUXE,17400.0,19500.0,85.0,0.78\n"
        "2026-08-02,SUITE,31400.0,35000.0,90.0,0.85\n"
        "2026-08-03,STANDARD,9800.0,10500.0,65.0,0.55\n"
        "2026-08-04,VILLA,101600.0,115000.0,95.0,0.92\n"
        "2026-08-05,PRESIDENTIAL,63000.0,72000.0,80.0,0.80\n"
    )
    return Response(
        content=csv_content,
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=pms_historical_revenue_template.csv"}
    )


@router.post("/import-historical")
async def import_historical_data(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """
    Upload endpoint for resort managers to import historical CSV or JSON PMS exports
    into PostgreSQL and immediately retrain the Scikit-Learn revenue optimization model.
    """
    file_bytes = await file.read()
    filename = file.filename or "historical.csv"
    result = import_historical_records(db, file_bytes, filename)
    if not result.get("success"):
        raise HTTPException(status_code=400, detail=result.get("message"))
    return result

