import os
from dotenv import load_dotenv
load_dotenv()

from sqlmodel import Session, select
from app.database import engine
from app.models import User, StaffProfile, RoleName
from app.core.security import get_password_hash

STAFF_ACCOUNTS = [
    {
        "email": "admin@resort.demo",
        "password": "demo123",
        "role": RoleName.ADMIN,
        "name": "Alexander Wright",
        "department": "Executive Management",
        "phone": "+1 555-0100"
    },
    {
        "email": "frontdesk@resort.demo",
        "password": "demo123",
        "role": RoleName.FRONT_DESK,
        "name": "Priya Sharma",
        "department": "Front Desk Operations",
        "phone": "+1 555-0101"
    },
    {
        "email": "traveldesk@resort.demo",
        "password": "demo123",
        "role": RoleName.FRONT_DESK,
        "name": "Rajesh Verma",
        "department": "Travel Desk",
        "phone": "+1 555-0102"
    },
    {
        "email": "housekeeping@resort.demo",
        "password": "demo123",
        "role": RoleName.HOUSEKEEPING,
        "name": "Maria Santos",
        "department": "Housekeeping",
        "phone": "+1 555-0103"
    },
    {
        "email": "maintenance@resort.demo",
        "password": "demo123",
        "role": RoleName.MAINTENANCE,
        "name": "David Chen",
        "department": "Engineering & Maintenance",
        "phone": "+1 555-0104"
    },
    {
        "email": "restaurant@resort.demo",
        "password": "demo123",
        "role": RoleName.RESTAURANT,
        "name": "Sofia Garcia",
        "department": "Food & Beverage",
        "phone": "+1 555-0105"
    }
]

def seed_all_staff():
    print("Seeding all staff accounts...")
    with Session(engine) as db:
        for acc in STAFF_ACCOUNTS:
            user = db.exec(select(User).where(User.email == acc["email"])).first()
            if not user:
                print(f"Creating user {acc['email']}...")
                user = User(
                    email=acc["email"],
                    passwordHash=get_password_hash(acc["password"]),
                    role=acc["role"]
                )
                db.add(user)
                db.commit()
                db.refresh(user)
            else:
                # Update role and password if needed
                user.role = acc["role"]
                user.passwordHash = get_password_hash(acc["password"])
                db.add(user)
                db.commit()
                db.refresh(user)

            # Ensure StaffProfile exists
            profile = db.exec(select(StaffProfile).where(StaffProfile.userId == user.id)).first()
            if not profile:
                print(f"Creating profile for {acc['name']} ({acc['department']})...")
                profile = StaffProfile(
                    userId=user.id,
                    name=acc["name"],
                    department=acc["department"],
                    phone=acc["phone"]
                )
                db.add(profile)
            else:
                profile.name = acc["name"]
                profile.department = acc["department"]
                profile.phone = acc["phone"]
                db.add(profile)
            db.commit()

    print("All staff accounts and profiles seeded successfully!")

if __name__ == "__main__":
    seed_all_staff()
