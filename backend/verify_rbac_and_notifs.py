import urllib.request
import json

BASE_URL = "http://localhost:8000"

def test_rbac_and_notifications():
    print("1. Testing GET /api/admin/notifications...")
    req = urllib.request.Request(f"{BASE_URL}/api/admin/notifications")
    with urllib.request.urlopen(req) as resp:
        assert resp.status == 200
        data = json.loads(resp.read().decode("utf-8"))
        assert data["success"] is True
        notifs = data["data"]["notifications"]
        unread = data["data"]["unreadCount"]
        print(f"   Success: {len(notifs)} operational alerts returned, {unread} marked unread/high priority.")
        if notifs:
            print(f"   Sample alert: [{notifs[0]['priority']}] {notifs[0]['title']} -> {notifs[0]['message']}")

    print("\n2. Testing GET /api/auth/session?type=staff dynamic profile...")
    req = urllib.request.Request(f"{BASE_URL}/api/auth/session?type=staff")
    with urllib.request.urlopen(req) as resp:
        assert resp.status == 200
        data = json.loads(resp.read().decode("utf-8"))
        assert data["success"] is True
        user = data["data"]["user"]
        print(f"   User Profile -> Name: '{user.get('name')}', Role: '{user.get('role')}', Dept: '{user.get('department')}'")
        assert user.get("name") is not None
        assert user.get("department") is not None

    print("\n3. Testing Role-Based Access Control in /api/staff/requests...")
    # Test as Housekeeping staff
    # Log in as housekeeping@resort.demo
    login_data = json.dumps({"email": "housekeeping@resort.demo", "password": "demo123"}).encode("utf-8")
    req = urllib.request.Request(
        f"{BASE_URL}/api/auth/login",
        data=login_data,
        headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(req) as resp:
        cookies = resp.headers.get("Set-Cookie", "")
        # Extract session cookie
        session_val = None
        for part in cookies.split(";"):
            if "session=" in part:
                session_val = part.strip()
                break

    assert session_val is not None, "Failed to get session cookie for housekeeping"

    # Query staff requests with housekeeping session
    req = urllib.request.Request(
        f"{BASE_URL}/api/staff/requests",
        headers={"Cookie": session_val}
    )
    with urllib.request.urlopen(req) as resp:
        data = json.loads(resp.read().decode("utf-8"))
        reqs = data["data"]["requests"]
        print(f"   Housekeeping staff request count: {len(reqs)}")
        for r in reqs:
            # Must ONLY be HOUSEKEEPING
            assert r["type"] == "HOUSEKEEPING", f"Leak detected! Housekeeping saw {r['type']}"
        print("   Verified: Housekeeping staff CANNOT see maintenance, room service, or other department tasks!")

    print("\nALL RBAC & NOTIFICATION TESTS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    test_rbac_and_notifications()
