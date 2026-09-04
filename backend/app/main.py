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

app = FastAPI(title="Smart Resort 360 Backend", version="1.0.0")

FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_URL, "http://localhost:3000", "http://localhost:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router, prefix="/api/auth", tags=["auth"])
app.include_router(guest_router, prefix="/api/guest", tags=["guest"])
app.include_router(staff_router, prefix="/api/staff", tags=["staff"])
app.include_router(admin_router, prefix="/api/admin", tags=["admin"])
app.include_router(chat_router, prefix="/api/chat", tags=["chat"])
app.include_router(health_router, prefix="/api/health", tags=["health"])
app.include_router(guest_journey_router, prefix="/api/v1/guest-journey", tags=["guest-journey"])


from seed import seed_database

@app.on_event("startup")
def on_startup():
    try:
        seed_database()
    except Exception as err:
        print(f"Notice during startup seeding: {err}")

@app.get("/")
async def root():
    return {"message": "Smart Resort 360 API is running with seeded database."}


