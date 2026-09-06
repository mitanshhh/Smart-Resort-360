from fastapi import APIRouter, Depends, HTTPException, Query
from sqlmodel import Session, select
from typing import Optional, List, Dict, Any
from pydantic import BaseModel
from datetime import datetime, timezone

from app.database import get_db
from app.models import (
    MenuItem,
    MenuChangeRequest,
    ServiceRequest,
    ServiceRequestType,
    ServiceRequestStatus,
    Room,
    Stay,
    Guest,
    utcnow
)
from app.core.menu_seed import seed_menu_items_if_empty

router = APIRouter()

class MenuProposalRequest(BaseModel):
    action: str  # "ADD", "UPDATE", "DELETE"
    menuItemId: Optional[str] = None
    proposedData: Dict[str, Any]
    submittedNotes: Optional[str] = None
    submittedByName: Optional[str] = "Executive Chef"

@router.get("/menu")
def get_chef_menu(
    category: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """
    Returns full culinary menu for Chef dashboard with weights, allergens, ingredients, and pricing.
    """
    seed_menu_items_if_empty(db)
    stmt = select(MenuItem).order_by(MenuItem.categoryKey, MenuItem.name)
    if category and category != "ALL":
        stmt = stmt.where(MenuItem.categoryKey == category)
    
    items = db.exec(stmt).all()
    return {
        "success": True,
        "items": [
            {
                "id": item.id,
                "name": item.name,
                "categoryKey": item.categoryKey,
                "categoryLabel": item.categoryLabel,
                "description": item.description,
                "price": item.price,
                "portionWeight": item.portionWeight or "Standard Portion",
                "dietaryType": item.dietaryType or "VEG",
                "isSpicy": item.isSpicy or False,
                "allergens": item.allergens or [],
                "ingredients": item.ingredients or [],
                "prepTimeMinutes": item.prepTimeMinutes or 20,
                "imageUrl": item.imageUrl,
                "isAvailable": item.isAvailable,
                "createdAt": item.createdAt.isoformat() if hasattr(item.createdAt, 'isoformat') else None,
                "updatedAt": item.updatedAt.isoformat() if hasattr(item.updatedAt, 'isoformat') else None,
            }
            for item in items
        ]
    }

@router.post("/menu/propose")
def propose_menu_change(
    req: MenuProposalRequest,
    db: Session = Depends(get_db)
):
    """
    Chef proposes an addition, edit, or removal of a dish.
    Requires Admin review and approval before reflecting to guests.
    """
    action_upper = req.action.upper()
    if action_upper not in ["ADD", "UPDATE", "DELETE"]:
        raise HTTPException(status_code=400, detail="Invalid action. Must be ADD, UPDATE, or DELETE.")

    if action_upper in ["UPDATE", "DELETE"] and not req.menuItemId:
        raise HTTPException(status_code=400, detail="menuItemId is required for UPDATE or DELETE.")

    # If UPDATE or DELETE, verify item exists
    if req.menuItemId:
        existing = db.get(MenuItem, req.menuItemId)
        if not existing:
            raise HTTPException(status_code=404, detail=f"Menu item {req.menuItemId} not found.")

    change_req = MenuChangeRequest(
        action=action_upper,
        menuItemId=req.menuItemId,
        proposedData=req.proposedData,
        status="PENDING",
        submittedByName=req.submittedByName or "Executive Chef",
        submittedNotes=req.submittedNotes
    )
    db.add(change_req)
    db.commit()
    db.refresh(change_req)

    return {
        "success": True,
        "message": f"Proposal to {action_upper} menu item sent to Resort Admin for approval.",
        "proposalId": change_req.id,
        "status": change_req.status
    }

@router.get("/proposals")
def get_chef_proposals(
    status: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """
    Returns history and current status of all menu modification requests.
    """
    stmt = select(MenuChangeRequest).order_by(MenuChangeRequest.createdAt.desc())
    if status and status.upper() != "ALL":
        stmt = stmt.where(MenuChangeRequest.status == status.upper())

    proposals = db.exec(stmt).all()
    res = []
    for p in proposals:
        original_item = db.get(MenuItem, p.menuItemId) if p.menuItemId else None
        res.append({
            "id": p.id,
            "action": p.action,
            "menuItemId": p.menuItemId,
            "originalItemName": original_item.name if original_item else None,
            "proposedData": p.proposedData,
            "status": p.status,
            "submittedByName": p.submittedByName,
            "submittedNotes": p.submittedNotes,
            "adminNotes": p.adminNotes,
            "createdAt": p.createdAt.isoformat() if hasattr(p.createdAt, 'isoformat') else None,
            "reviewedAt": p.reviewedAt.isoformat() if hasattr(p.reviewedAt, 'isoformat') and p.reviewedAt else None,
        })

    return {
        "success": True,
        "proposals": res
    }

@router.delete("/proposals/{proposal_id}")
def withdraw_chef_proposal(
    proposal_id: str,
    db: Session = Depends(get_db)
):
    """
    Chef can withdraw/cancel a pending proposal before it is reviewed.
    """
    prop = db.get(MenuChangeRequest, proposal_id)
    if not prop:
        raise HTTPException(status_code=404, detail="Proposal not found.")
    if prop.status != "PENDING":
        raise HTTPException(status_code=400, detail="Cannot withdraw a proposal that has already been reviewed.")

    db.delete(prop)
    db.commit()
    return {"success": True, "message": "Proposal withdrawn successfully."}

@router.get("/live-orders")
def get_chef_live_orders(
    db: Session = Depends(get_db)
):
    """
    Returns real-time kitchen & in-room dining orders with guest name, room number, and structured dishes.
    """
    stmt = select(ServiceRequest).where(
        ServiceRequest.type == ServiceRequestType.ROOM_SERVICE
    ).order_by(ServiceRequest.createdAt.desc())

    orders = db.exec(stmt).all()
    results = []
    for o in orders:
        room_num = "Unknown Room"
        if o.roomId:
            r = db.get(Room, o.roomId)
            if r:
                room_num = f"Room {r.number}"
        guest_name = "Guest"
        if o.stayId:
            s = db.get(Stay, o.stayId)
            if s and s.guestId:
                g = db.get(Guest, s.guestId)
                if g:
                    guest_name = f"{g.firstName} {g.lastName}".strip()

        meta = o.metadata_ or {}
        results.append({
            "id": o.id,
            "roomNumber": room_num,
            "guestName": guest_name,
            "status": o.status.value if hasattr(o.status, 'value') else str(o.status),
            "priority": o.priority.value if hasattr(o.priority, 'value') else str(o.priority),
            "description": o.description,
            "items": meta.get("items", []),
            "totalPrice": meta.get("totalPrice", 0.0),
            "specialNotes": meta.get("specialNotes", ""),
            "createdAt": o.createdAt.isoformat() if hasattr(o.createdAt, 'isoformat') else None,
            "acceptedAt": o.acceptedAt.isoformat() if hasattr(o.acceptedAt, 'isoformat') and o.acceptedAt else None,
            "completedAt": o.completedAt.isoformat() if hasattr(o.completedAt, 'isoformat') and o.completedAt else None,
        })

    return {
        "success": True,
        "orders": results
    }
