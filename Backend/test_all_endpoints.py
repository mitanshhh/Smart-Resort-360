import os, sys, asyncio
from dotenv import load_dotenv
load_dotenv()

# Ensure utf-8 output encoding
if sys.platform == "win32":
    sys.stdout.reconfigure(encoding="utf-8")

from sqlmodel import Session
from app.database import engine
from app.api.routes_admin import (
    get_admin_dashboard, get_admin_rooms, get_admin_guests,
    get_admin_bookings, get_admin_inventory, get_admin_revenue,
    get_staff_schedule
)
from app.api.routes_staff import get_staff_requests

async def main():
    print("Testing DB and routers...")
    with Session(engine) as db:
        # 1. Staff requests (ALL)
        reqs_all = await get_staff_requests(type="ALL", db=db)
        print("Staff requests (ALL):", len(reqs_all["data"]["requests"]))

        # 2. Staff requests (ROOM_SERVICE)
        reqs_food = await get_staff_requests(type="ROOM_SERVICE", db=db)
        print("Staff requests (ROOM_SERVICE):", len(reqs_food["data"]["requests"]))
        for r in reqs_food["data"]["requests"]:
            print(f"  -> Found Food Order ID: {r['id']}, Room: {r['roomNumber']}, Guest: {r['guestName']}")

        # 3. Admin dashboard
        dash = await get_admin_dashboard(db=db)
        print("Admin dashboard stats:", dash["data"]["stats"])
        print("Admin recent requests count:", len(dash["data"]["recentRequests"]))

        # 4. Admin rooms
        rooms = await get_admin_rooms(db=db)
        print("Admin rooms count:", len(rooms["data"]["rooms"]))

        # 5. Admin guests
        guests = await get_admin_guests(db=db)
        print("Admin guests count:", len(guests["data"]["guests"]))

        # 6. Admin bookings
        bookings = await get_admin_bookings(db=db)
        print("Admin bookings count:", len(bookings["data"]["bookings"]))

        # 7. Admin inventory & food analytics
        inv = await get_admin_inventory(db=db)
        print("Admin inventory total SKUs:", inv["data"]["totalSkus"])
        print("Top popular dishes parsed from food orders:", inv["data"]["topPopularDishes"])

        # 8. Admin revenue
        rev = await get_admin_revenue(db=db)
        print("Admin revenue current occupancy:", rev["data"]["currentOccupancy"])

        # 9. Admin staff schedule
        sched = await get_staff_schedule(db=db)
        print("Admin staff schedule members count:", len(sched["data"]["staffMembers"]))

    print("\nALL ENDPOINTS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    asyncio.run(main())
