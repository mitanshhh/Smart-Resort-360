import asyncio
from sqlmodel import Session
from app.database import engine
from app.api.routes_admin import get_room_qr, regenerate_room_qr, get_admin_rooms

async def test():
    with Session(engine) as db:
        rooms_res = await get_admin_rooms(db=db)
        rooms = rooms_res['data']['rooms']
        for r in rooms:
            num = r['number']
            rid = r['id']
            qid = r['qrIdentifier']
            print(f"Room: {num}, id: {rid}, qrIdentifier: {qid}")
            qr_res = await get_room_qr(roomId=rid, request=None, db=db)
            print(f"  -> QR status: {qr_res.status_code}, bytes: {len(qr_res.body)}, type: {qr_res.media_type}")

        # Test regeneration on Room 101
        regen_res = await regenerate_room_qr(roomId="room_101", db=db)
        print("Regenerate response:", regen_res["success"], "new QR:", regen_res["data"]["room"]["qrIdentifier"])

if __name__ == "__main__":
    asyncio.run(test())
