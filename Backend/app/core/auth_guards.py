from fastapi import Request, HTTPException, Depends
from sqlmodel import Session, select
from typing import Optional, Tuple
from datetime import datetime, timezone

from app.database import get_db
from app.models import User, GuestSession, Stay, Room, RoleName, StayStatus

def get_current_staff_user(request: Request, db: Session = Depends(get_db)) -> User:
    """
    Validates staff/admin session from cookie or Authorization header.
    Raises 401 if unauthenticated.
    """
    token = None
    cookie = request.cookies.get("session")
    if cookie and cookie.startswith("dummy_session_token_"):
        token = cookie.replace("dummy_session_token_", "")
    
    if not token:
        auth_header = request.headers.get("Authorization") or request.headers.get("authorization")
        if auth_header and auth_header.startswith("Bearer "):
            token = auth_header.replace("Bearer ", "").replace("dummy_session_token_", "").strip()
            
    if not token:
        raise HTTPException(status_code=401, detail="Authentication required. Please log in to staff portal.")
        
    user = db.get(User, token)
    if not user:
        raise HTTPException(status_code=401, detail="Session invalid or user not found.")
        
    return user

def get_current_admin_user(request: Request, db: Session = Depends(get_db)) -> User:
    """
    Validates that the authenticated user has ADMIN or SUPER_ADMIN role.
    Raises 401 if unauthenticated, 403 if insufficient permissions.
    """
    user = get_current_staff_user(request, db)
    role_str = user.role.value if hasattr(user.role, "value") else str(user.role)
    if role_str not in ["ADMIN", "SUPER_ADMIN", RoleName.ADMIN, RoleName.SUPER_ADMIN]:
        raise HTTPException(status_code=403, detail="Forbidden: Administrator privileges required.")
    return user

def get_authenticated_guest_session(request: Request, db: Session = Depends(get_db)) -> Tuple[GuestSession, Stay]:
    """
    Authenticates the guest via cookie or header.
    Validates that the session is active and not expired.
    Also validates that if the URL/headers specify a room or stayId,
    it strictly matches the authenticated session to prevent URL tampering.
    """
    session_id = None
    cookie = request.cookies.get("guest_session")
    if cookie:
        session_id = cookie.replace("guest_session_", "").strip()
        
    if not session_id:
        session_id = request.headers.get("x-guest-session")
        if session_id:
            session_id = session_id.replace("guest_session_", "").strip()
            
    if not session_id:
        auth_header = request.headers.get("Authorization") or request.headers.get("authorization")
        if auth_header and auth_header.startswith("Bearer "):
            session_id = auth_header.replace("Bearer ", "").replace("guest_session_", "").strip()

    if not session_id:
        raise HTTPException(
            status_code=401, 
            detail="No active guest session found. Please scan your room QR code or verify your reservation."
        )

    # 1. Retrieve GuestSession from DB
    sess = db.get(GuestSession, session_id)
    if not sess:
        sess = db.exec(select(GuestSession).where(GuestSession.tokenHash == session_id)).first()

    if not sess:
        raise HTTPException(
            status_code=401, 
            detail="Guest session is invalid or has expired. Please re-authenticate."
        )

    # Check expiry
    now = datetime.now(timezone.utc)
    exp = sess.expiresAt
    if exp.tzinfo is None:
        exp = exp.replace(tzinfo=timezone.utc)
    if exp < now:
        raise HTTPException(
            status_code=401, 
            detail="Guest session has expired. Please scan your room QR code to renew access."
        )

    stay = db.get(Stay, sess.stayId)
    if not stay:
        raise HTTPException(status_code=401, detail="Stay record for this session could not be found.")

    # URL Tampering Check:
    # If the user or client explicitly specified roomCode/room or stayId in query params or headers,
    # it MUST match this authenticated session!
    param_room = request.query_params.get("roomCode") or request.query_params.get("room") or request.headers.get("x-room-code")
    if param_room:
        clean_param = str(param_room).strip().replace("room_", "").replace("Room ", "")
        actual_room = db.get(Room, stay.roomId)
        if actual_room:
            # Check match against both room number and qrIdentifier
            if clean_param != actual_room.number and clean_param != actual_room.qrIdentifier:
                raise HTTPException(
                    status_code=403,
                    detail=f"Access Denied: You are authenticated for Room {actual_room.number}. You cannot access Room {clean_param}."
                )

    param_stay_id = request.query_params.get("stayId")
    if param_stay_id and str(param_stay_id).strip() != str(stay.id):
        raise HTTPException(
            status_code=403,
            detail="Access Denied: You are not authorized to view or modify this reservation record."
        )

    return sess, stay

def get_current_guest_stay(request: Request, db: Session = Depends(get_db)) -> Stay:
    """
    Dependency that returns the authenticated Stay object.
    Enforces that the stay is in an active or checked-in state.
    """
    _, stay = get_authenticated_guest_session(request, db)
    
    # Active stay check
    status_val = stay.status.value if hasattr(stay.status, "value") else str(stay.status)
    if status_val in ["CHECKED_OUT", "COMPLETED", "CANCELLED"]:
        raise HTTPException(
            status_code=403, 
            detail="Your stay has concluded. Please visit /guest/bill to view your final departure folio."
        )

    return stay
