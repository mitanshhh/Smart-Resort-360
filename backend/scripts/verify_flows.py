import urllib.request
import json
import sys

BASE_URL = 'http://127.0.0.1:8000'

def get_json(url):
    req = urllib.request.Request(url)
    with urllib.request.urlopen(req) as res:
        return json.loads(res.read().decode('utf-8'))

def post_json(url, data):
    req = urllib.request.Request(url, data=json.dumps(data).encode('utf-8'), headers={'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req) as res:
            return res.status, json.loads(res.read().decode('utf-8'))
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode('utf-8'))

def run_tests():
    print('=== 1. TESTING ACTIVITY SLOT AVAILABILITY & CAPACITY ENFORCEMENT ===')
    feats = get_json(f'{BASE_URL}/api/guest/features')['data']['features']
    cabana = next(f for f in feats if 'Cabana' in f['name'] or f['capacity'] <= 4)
    print(f"Using feature: {cabana['name']} (Capacity: {cabana['capacity']})")

    date_str = '2026-09-15'
    slot_str = '04:30 PM'

    # Check initial availability
    avail = get_json(f"{BASE_URL}/api/guest/features/{cabana['id']}/availability?date={date_str}")
    target_slot = next(s for s in avail['slots'] if s['timeSlot'] == slot_str)
    print(f"Initial slot status: {target_slot}")

    # Book the slot up to full capacity
    status, book_res = post_json(f'{BASE_URL}/api/guest/features/book', {
        'featureId': cabana['id'],
        'date': date_str,
        'timeSlot': slot_str,
        'guestCount': cabana['capacity'],
        'roomCode': '101'
    })
    print(f"Booking response (status {status}):", book_res['data']['message'] if status == 200 else book_res)

    # Re-check availability - MUST BE BOOKED / FULL
    avail2 = get_json(f"{BASE_URL}/api/guest/features/{cabana['id']}/availability?date={date_str}")
    target_slot2 = next(s for s in avail2['slots'] if s['timeSlot'] == slot_str)
    print(f"After booking slot status: isBooked={target_slot2['isBooked']}, spotsLeft={target_slot2['spotsLeft']}, label=\"{target_slot2['statusLabel']}\"")
    assert target_slot2['isBooked'] == True, 'Slot should be marked isBooked: true'
    assert target_slot2['spotsLeft'] == 0, 'Spots left should be 0'

    # Attempt to overbook the slot - MUST BE REJECTED WITH 400
    status_over, book_over = post_json(f'{BASE_URL}/api/guest/features/book', {
        'featureId': cabana['id'],
        'date': date_str,
        'timeSlot': slot_str,
        'guestCount': 1,
        'roomCode': '101'
    })
    print(f"Overbooking attempt (status {status_over}):", book_over['detail'])
    assert status_over == 400, 'Overbooking must return status 400'

    print('\n=== 2. TESTING CHEF PROPOSAL -> ADMIN APPROVAL -> GUEST MENU ===')
    import time
    unique_suffix = str(int(time.time()))[-4:]
    dish_name = f"Golden Saffron Malai Kofta {unique_suffix}"

    chef_dish = {
        'action': 'ADD',
        'proposedData': {
            'name': dish_name,
            'categoryKey': 'mains_veg',
            'categoryLabel': 'Main Course (Veg)',
            'price': 520,
            'portionWeight': '340g (4 pcs)',
            'dietaryType': 'VEG',
            'isSpicy': False,
            'allergens': ['Dairy', 'Tree Nuts'],
            'ingredients': ['Paneer', 'Khoya', 'Cashews', 'Saffron', 'Cream'],
            'prepTimeMinutes': 25,
            'description': 'Delicate paneer and khoya dumplings simmered in a velvety saffron cashew cream sauce.'
        },
        'submittedByName': 'Executive Chef Vikram',
        'submittedNotes': 'Chef signature addition for luxury dinner'
    }

    # Chef submits proposal
    p_status, p_res = post_json(f'{BASE_URL}/api/chef/menu/propose', chef_dish)
    print(f"Chef proposal submitted (status {p_status}): proposalId={p_res['proposalId']}")

    # Verify unapproved dish is not in guest menu
    guest_menu_before = get_json(f'{BASE_URL}/api/guest/dining/menu')['items']
    assert not any(d['name'] == dish_name for d in guest_menu_before), 'Unapproved dish must not appear in guest menu'
    print(f"Verified: Unapproved dish '{dish_name}' is NOT in guest menu.")

    # Admin approves the proposal
    admin_status, admin_res = post_json(f"{BASE_URL}/api/admin/menu/requests/{p_res['proposalId']}/approve", {
        'adminNotes': 'Approved. Excellent addition to evening dining.'
    })
    print(f"Admin approval (status {admin_status}):", admin_res['message'])

    # Verify it IS NOW VISIBLE to guests with portion weight & allergens
    guest_menu_after = get_json(f'{BASE_URL}/api/guest/dining/menu')['items']
    approved_dish = next(d for d in guest_menu_after if d['name'] == dish_name)
    print(f"Approved dish in guest menu: Name=\"{approved_dish['name']}\", Weight=\"{approved_dish['portionWeight']}\", Allergens={approved_dish['allergens']}, Price=INR {approved_dish['price']}")

    print('\n=== 3. TESTING DIRECT GUEST IN-ROOM DINING ORDER TO CHEF ===')
    order_payload = {
        'roomCode': '101',
        'items': [
            {
                'id': approved_dish['id'],
                'name': approved_dish['name'],
                'price': approved_dish['price'],
                'quantity': 1,
                'portionWeight': approved_dish['portionWeight'],
                'allergens': approved_dish['allergens']
            },
            {
                'id': 'item_21',
                'name': 'Fresh Tender Coconut',
                'price': 150,
                'quantity': 2,
                'portionWeight': '350ml',
                'allergens': []
            }
        ],
        'specialNotes': 'Please serve with extra napkins and cutlery.'
    }
    ord_status, ord_res = post_json(f'{BASE_URL}/api/guest/dining/order', order_payload)
    print(f"Order placement (status {ord_status}):", ord_res['message'])
    print(f"Order details: ID={ord_res['order']['id']}, Room={ord_res['order']['roomNumber']}, Total=INR {ord_res['order']['totalPrice']}, Est={ord_res['order']['estimatedDelivery']}")

    # Check Chef dispatch board
    chef_orders = get_json(f'{BASE_URL}/api/chef/live-orders')['orders']
    placed_order_at_chef = next(o for o in chef_orders if o['id'] == ord_res['order']['id'])
    print(f"Chef live board confirmed: Room={placed_order_at_chef['roomNumber']}, Items={len(placed_order_at_chef['items'])}, Total=INR {placed_order_at_chef['totalPrice']}")

    # Check Guest bill / folio
    bill = get_json(f'{BASE_URL}/api/guest/bill?stayId=sty_101')['data']['bill']
    dining_line_items = [li for li in bill['lineItems'] if li['category'] == 'FOOD_AND_BEVERAGE']
    print(f"Guest bill line items count: {len(dining_line_items)}")
    for item in dining_line_items[-2:]:
        print(f" - {item['description']} (Qty: {item['quantity']}, INR {item['amount']})")

    print('\n>>> ALL AUTOMATED VERIFICATION CHECKS PASSED PERFECTLY! <<<')

if __name__ == '__main__':
    run_tests()
