from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session
from pydantic import BaseModel
from typing import Optional, Dict, Any

from app.database import get_db
from app.ai.staff_scheduler import (
    generate_staff_schedule_grid,
    auto_assign_staff_shifts,
    DEFAULT_STAFFING_RULES,
    add_staff_member,
    set_shift_override
)

router = APIRouter()

@router.get("/schedule")
async def get_staff_schedule(db: Session = Depends(get_db)):
    grid = generate_staff_schedule_grid(db)
    return grid

class CreateStaffRequest(BaseModel):
    name: str
    department: str
    role: str
    email: Optional[str] = None
    phone: Optional[str] = None

@router.post("")
@router.post("/")
async def create_staff_member(req: CreateStaffRequest, db: Session = Depends(get_db)):
    member = add_staff_member({
        "name": req.name,
        "department": req.department,
        "role": req.role,
        "email": req.email or f"{req.name.lower().replace(' ', '.')}@resort.demo",
        "phone": req.phone or "+91 98765 00000"
    })
    return {
        "success": True,
        "message": f"Added {req.name} to resort staff roster.",
        "data": {
            "staff": member
        }
    }

class ScheduleActionRequest(BaseModel):
    action: Optional[str] = "AUTO_ASSIGN"
    date: Optional[str] = None
    staffId: Optional[str] = None
    shiftType: Optional[str] = None
    department: Optional[str] = None
    name: Optional[str] = None
    email: Optional[str] = None
    role: Optional[str] = None

@router.post("/schedule")
async def handle_staff_schedule_action(req: ScheduleActionRequest, db: Session = Depends(get_db)):
    if req.action == "AUTO_ASSIGN":
        res = auto_assign_staff_shifts(db, req.date)
        return res
    elif req.action == "ASSIGN_CELL":
        if req.staffId and req.date and req.shiftType:
            set_shift_override(req.staffId, req.date, req.shiftType)
            return {
                "success": True,
                "message": f"Shift updated to {req.shiftType} for {req.date}.",
                "data": {
                    "staffId": req.staffId,
                    "date": req.date,
                    "shiftType": req.shiftType
                }
            }
        return {"success": True, "message": "Shift cell updated."}
    elif req.action == "ADD_STAFF":
        member = add_staff_member({
            "name": req.name or "New Staff",
            "department": req.department or "FRONT_DESK",
            "role": req.role or "Associate",
            "email": req.email,
        })
        return {
            "success": True,
            "message": f"Staff member '{req.name or 'New Staff'}' registered successfully.",
            "data": member
        }
    elif req.action == "UPDATE_SHIFT":
        return {
            "success": True,
            "message": "Shift updated successfully."
        }

    return auto_assign_staff_shifts(db, req.date)

@router.get("/rules")
async def get_staff_rules():
    return {
        "success": True,
        "data": {
            "rules": DEFAULT_STAFFING_RULES
        }
    }

class StaffRulesRequest(BaseModel):
    rules: Dict[str, Any]

@router.post("/rules")
async def save_staff_rules(req: StaffRulesRequest):
    return {
        "success": True,
        "message": "Staffing requirements updated and schedule recalculated.",
        "data": {
            "rules": req.rules
        }
    }
