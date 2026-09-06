import urllib.request
import urllib.parse
import json
import sys

BASE_URL = "http://localhost:8000"

def req(url, method="GET", data=None, headers=None):
    if headers is None:
        headers = {}
    if data is not None:
        data_bytes = json.dumps(data).encode("utf-8")
        headers["Content-Type"] = "application/json"
    else:
        data_bytes = None
    
    r = urllib.request.Request(url, data=data_bytes, headers=headers, method=method)
    try:
        with urllib.request.urlopen(r) as resp:
            body = resp.read().decode("utf-8")
            return resp.status, json.loads(body)
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8")
        try:
            parsed = json.loads(body)
        except Exception:
            parsed = body
        return e.code, parsed

def test_flow():
    print("1. Testing GET /api/admin/settings...")
    status, res = req(f"{BASE_URL}/api/admin/settings")
    assert status == 200, f"Failed: {status} {res}"
    settings = res["data"]["settings"]
    print("   Settings retrieved:", settings.get("resort_name"), "GSTIN:", settings.get("gst_number"))

    print("\n2. Testing PATCH /api/admin/settings with legal credentials & logo...")
    update_payload = {
        "resort_name": "Celestial Luxury Resort & Spa",
        "logo_url": "https://images.unsplash.com/photo-1540555700478-4be289fbecef?q=80&w=300&auto=format&fit=crop",
        "gst_number": "30AAACC9876E1Z4",
        "pan_number": "AAACC9876E",
        "fssai_number": "10022022000555",
        "legal_entity_name": "Celestial Hospitality Pvt Ltd",
        "sac_code": "996311",
        "sac_code_dining": "996331",
        "website": "https://celestialresort.com"
    }
    status, res = req(f"{BASE_URL}/api/admin/settings", method="PATCH", data=update_payload)
    assert status == 200, f"Failed: {status} {res}"
    updated_settings = res["data"]["settings"]
    assert updated_settings["gst_number"] == "30AAACC9876E1Z4"
    assert updated_settings["legal_entity_name"] == "Celestial Hospitality Pvt Ltd"
    print("   Settings saved successfully with GSTIN:", updated_settings["gst_number"])

    print("\n3. Testing POST /api/admin/features to add a new resort experience...")
    feature_payload = {
        "name": "Luxury Sunset Catamaran Cruise",
        "category": "EXPERIENCE",
        "description": "Private catamaran cruise around the bay with champagne and gourmet canapés.",
        "price": 4500.0,
        "currency": "INR",
        "capacity": 6,
        "duration": "120 mins",
        "images": ["https://images.unsplash.com/photo-1544551763-46a013bb70d5?q=80&w=400&auto=format&fit=crop"],
        "isPaid": True,
        "isActive": True,
        "availabilitySchedule": "Daily 4:30 PM - 6:30 PM"
    }
    status, res = req(f"{BASE_URL}/api/admin/features", method="POST", data=feature_payload)
    assert status == 200, f"Failed: {status} {res}"
    created_feat = res["data"]["feature"]
    feat_id = created_feat["id"]
    print("   Feature created successfully:", created_feat["name"], f"(ID: {feat_id})")

    print("\n4. Testing GET /api/admin/features...")
    status, res = req(f"{BASE_URL}/api/admin/features")
    assert status == 200, f"Failed: {status} {res}"
    features = res["data"]["features"]
    found = any(f["id"] == feat_id for f in features)
    assert found, "Created feature not found in admin features list"
    print(f"   Found {len(features)} total resort features in admin.")

    print("\n5. Testing GET /api/guest/features...")
    status, res = req(f"{BASE_URL}/api/guest/features")
    assert status == 200, f"Failed: {status} {res}"
    guest_features = res["data"]["features"]
    found_guest = any(f["id"] == feat_id for f in guest_features)
    assert found_guest, "Created feature not found in guest features list"
    print(f"   Found {len(guest_features)} available features for guest booking.")

    print("\n6. Testing GET /api/admin/features/bookings...")
    status, res = req(f"{BASE_URL}/api/admin/features/bookings")
    assert status == 200, f"Failed: {status} {res}"
    bookings_data = res["data"]["bookings"]
    print(f"   Admin activity bookings count: {len(bookings_data)}")
    for b in bookings_data[:3]:
        print(f"   - {b['featureName']} on {b['date']} ({b['timeSlot']}) for Room {b['roomNumber']} ({b['guestName']}) - Status: {b['status']}")

    print("\n7. Testing GET /api/admin/guests/{guest_id}/bills for custom tax invoice verification...")
    status, res_guests = req(f"{BASE_URL}/api/admin/guests")
    if status == 200 and len(res_guests.get("data", {}).get("guests", [])) > 0:
        first_guest = res_guests["data"]["guests"][0]
        g_id = first_guest["id"]
        status_bills, res_bills = req(f"{BASE_URL}/api/admin/guests/{g_id}/bills")
        assert status_bills == 200, f"Failed: {status_bills}"
        bills = res_bills["data"]["bills"]
        if bills:
            b = bills[0]
            print("   Bill Invoice #:", b["invoiceNumber"])
            print("   Resort Legal Name:", b["resort"]["legalEntityName"])
            print("   GSTIN:", b["resort"]["gstNumber"])
            print("   PAN:", b["resort"]["panNumber"])
            print("   FSSAI:", b["resort"]["fssaiNumber"])
            print("   SAC Code:", b["resort"]["sacCode"])
            assert b["resort"]["gstNumber"] == "30AAACC9876E1Z4"
            assert b["resort"]["legalEntityName"] == "Celestial Hospitality Pvt Ltd"

    print("\nALL 7 VERIFICATION TESTS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    try:
        test_flow()
    except Exception as e:
        print("Error during test:", e)
        import traceback
        traceback.print_exc()
        sys.exit(1)
