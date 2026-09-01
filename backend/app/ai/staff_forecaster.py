from datetime import datetime, timedelta
from typing import Dict, Any, List
from sqlmodel import Session, select

from app.models import StaffShiftSchedule, Room, Stay, StayStatus, ShiftType, ShiftStatus

DEPARTMENT_RATIOS = {
    "Housekeeping": {"staffPerRooms": 0.25, "minShiftHours": 8},
    "FrontDesk": {"staffPerRooms": 0.15, "minShiftHours": 8},
    "FoodAndBeverage": {"staffPerGuests": 0.10, "minShiftHours": 8},
    "Maintenance": {"staffPerRooms": 0.10, "minShiftHours": 8},
}

def generate_staff_schedule_forecast(db: Session) -> Dict[str, Any]:
    rooms = db.exec(select(Room)).all()
    total_rooms = len(rooms) if rooms else 10

    active_stays = db.exec(select(Stay).where(Stay.status.in_([StayStatus.CHECKED_IN, StayStatus.ACTIVE]))).all()
    active_guests = sum(s.adults + s.children for s in active_stays) if active_stays else 15
    occupancy_pct = round((len(active_stays) / total_rooms) * 100) if total_rooms > 0 else 60

    housekeeping_needed = max(round(total_rooms * (occupancy_pct / 100.0) * DEPARTMENT_RATIOS["Housekeeping"]["staffPerRooms"]), 2)
    frontdesk_needed = max(round(total_rooms * DEPARTMENT_RATIOS["FrontDesk"]["staffPerRooms"]), 2)
    fnb_needed = max(round(active_guests * DEPARTMENT_RATIOS["FoodAndBeverage"]["staffPerGuests"]), 3)
    maintenance_needed = max(round(total_rooms * DEPARTMENT_RATIOS["Maintenance"]["staffPerRooms"]), 1)

    total_staff_needed = housekeeping_needed + frontdesk_needed + fnb_needed + maintenance_needed

    today = datetime.now()
    projections = []
    days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]

    for i in range(7):
        target_date = today + timedelta(days=i)
        is_weekend = target_date.weekday() in [4, 5, 6]
        multiplier = 1.3 if is_weekend else 1.0

        projections.append({
            "date": target_date.strftime("%Y-%m-%d"),
            "day": days[target_date.weekday()],
            "projectedOccupancy": min(round(occupancy_pct * (1.2 if is_weekend else 0.9)), 100),
            "departmentRequirements": {
                "Housekeeping": round(housekeeping_needed * multiplier),
                "FrontDesk": round(frontdesk_needed * multiplier),
                "FoodAndBeverage": round(fnb_needed * multiplier),
                "Maintenance": round(maintenance_needed * multiplier)
            },
            "totalRequiredStaff": round(total_staff_needed * multiplier)
        })

    schedules = db.exec(select(StaffShiftSchedule)).all()
    current_schedule_data = [
        {
            "id": s.id,
            "staffName": s.staffName,
            "department": s.department,
            "date": s.date.strftime("%Y-%m-%d") if s.date else "",
            "shiftType": s.shiftType.value if hasattr(s.shiftType, 'value') else str(s.shiftType),
            "shiftHours": s.shiftHours,
            "status": s.status.value if hasattr(s.status, 'value') else str(s.status)
        } for s in schedules
    ]

    return {
        "success": True,
        "data": {
            "currentOccupancy": occupancy_pct,
            "activeGuestsCount": active_guests,
            "todayRequiredStaff": total_staff_needed,
            "departmentBreakdown": {
                "Housekeeping": housekeeping_needed,
                "FrontDesk": frontdesk_needed,
                "FoodAndBeverage": fnb_needed,
                "Maintenance": maintenance_needed
            },
            "sevenDayForecast": projections,
            "currentSchedules": current_schedule_data
        }
    }
