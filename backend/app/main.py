from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import os
from dotenv import load_dotenv
load_dotenv()
from app.api.routes_auth import router as auth_router
from app.api.routes_guest import router as guest_router
from app.api.routes_staff import router as staff_router
from app.api.routes_admin import router as admin_router
from app.api.routes_chat import router as chat_router
from app.api.routes_health import router as health_router
from app.api.routes_guest_journey import router as guest_journey_router
from app.api.routes_revenue import router as revenue_router
from app.api.routes_staff_schedule import router as staff_schedule_router
from app.api.routes_chef import router as chef_router
from app.api.routes_webhooks import router as webhooks_router
from app.api.routes_feedback import router as feedback_router
from app.api.routes_ai_engine import router as ai_engine_router
from app.database import engine
from sqlmodel import SQLModel, Session
from app.core.menu_seed import seed_menu_items_if_empty

app = FastAPI(title="Smart Resort 360 Backend", version="2.0.1")

@app.middleware("http")
async def bypass_localtunnel_header(request, call_next):
    response = await call_next(request)
    response.headers["bypass-tunnel-reminder"] = "true"
    return response

FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        FRONTEND_URL,
        "http://localhost:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:3001",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router, prefix="/api/auth", tags=["auth"])
app.include_router(guest_router, prefix="/api/guest", tags=["guest"])
app.include_router(staff_router, prefix="/api/staff", tags=["staff"])
app.include_router(admin_router, prefix="/api/admin", tags=["admin"])
app.include_router(chef_router, prefix="/api/chef", tags=["chef"])
app.include_router(chat_router, prefix="/api/chat", tags=["chat"])
app.include_router(health_router, prefix="/api/health", tags=["health"])
app.include_router(guest_journey_router, prefix="/api/v1/guest-journey", tags=["guest-journey"])
app.include_router(revenue_router, prefix="/api/revenue", tags=["revenue"])
app.include_router(revenue_router, prefix="/api/admin/revenue", tags=["revenue"])
app.include_router(webhooks_router, prefix="/api/webhooks", tags=["webhooks"])
app.include_router(webhooks_router, prefix="/api/v1/webhooks", tags=["webhooks"])
app.include_router(feedback_router, prefix="/api/admin/feedback", tags=["feedback"])
app.include_router(feedback_router, prefix="/api/feedback", tags=["feedback"])
app.include_router(ai_engine_router, prefix="/api/admin/ai", tags=["ai-engine"])



@app.on_event("startup")
def on_startup():
    """
    Production-safe startup: only ensures all database tables exist

    Does NOT wipe or re-seed data on every restart.

    To seed the database for the first time, run:
        python scripts/seed.py
    """
    import app.models  # noqa: F401 — register all models with SQLModel metadata
    try:
        SQLModel.metadata.create_all(engine)
        print("Database tables verified / created.")
        with Session(engine) as session:
            seed_menu_items_if_empty(session)
    except Exception as err:
        print(f"Warning: could not create tables on startup: {err}")



@app.get("/")
async def root():
    return {"message": "Smart Resort 360 API v2.0.1 is running."}


