import asyncio
import os
import sys

# Add backend directory to sys.path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.core.config import settings
from app.core.email_service import (
    render_otp_email,
    render_welcome_email,
    render_booking_confirmed_email,
    render_checkout_invoice_email,
    dispatch_resort_email
)

def test_template_generation():
    print("--- 1. Testing OTP Email Template ---")
    otp_html = render_otp_email(
        guest_name="John Doe",
        room_number="101",
        otp_code="123456",
        expiry_minutes=5
    )
    assert "123456" in otp_html, "OTP code missing in OTP template"
    assert "Room 101" in otp_html, "Room number missing in OTP template"
    assert "#0b0f19" in otp_html, "Dark background color missing"
    assert "linear-gradient(135deg, #059669 0%, #10b981 50%, #0d9488 100%)" in otp_html, "Emerald header gradient missing"
    print("✓ OTP Email Template valid")

    print("\n--- 2. Testing Welcome Unlock Email Template ---")
    welcome_html = render_welcome_email(
        guest_name="John Doe",
        room_number="101",
        wifi_ssid="CelestialResort_Guest_101",
        wifi_password="LuxuryStay2026!",
        check_out_time="11:00 AM"
    )
    assert "CelestialResort_Guest_101" in welcome_html, "Wi-Fi SSID missing"
    assert "LuxuryStay2026!" in welcome_html, "Wi-Fi Password missing"
    assert "Open Concierge Dashboard" in welcome_html, "Concierge CTA missing"
    print("✓ Welcome Unlock Email Template valid")

    print("\n--- 3. Testing Booking Confirmed Email Template ---")
    bkg_html = render_booking_confirmed_email(
        guest_name="John Doe",
        booking_id="bkg_101_test",
        room_number="101",
        room_type="DELUXE SUITE",
        check_in_str="Today at 3:00 PM",
        check_out_str="Sep 09, 2026 at 11:00 AM",
        total_amount=29400.0,
        currency="INR"
    )
    assert "BKG_101_TEST" in bkg_html, "Booking ID missing"
    assert "29,400.00" in bkg_html, "Total amount missing"
    print("✓ Booking Confirmed Email Template valid")

    print("\n--- 4. Testing Checkout Invoice & Feedback Email Template ---")
    bill_summary = {
        "room_charges": "₹ 25,000.00",
        "services_total": "₹ 4,400.00",
        "tax_service": "₹ 5,292.00",
        "grand_total": "₹ 34,692.00"
    }
    invoice_html = render_checkout_invoice_email(
        guest_name="John Doe",
        booking_id="bkg_101_test",
        room_number="101",
        bill_summary=bill_summary,
        farewell_note="We look forward to welcoming you back to our shores soon.",
        feedback_url="https://tally.so/r/rj4oXM"
    )
    assert "https://tally.so/r/rj4oXM" in invoice_html, "Feedback URL missing in invoice"
    assert "₹ 34,692.00" in invoice_html, "Grand total missing in invoice"
    print("✓ Checkout Invoice & Tally Feedback Email Template valid")

async def test_dispatch():
    print("\n--- 5. Testing Dual Dispatch to darkgaming48w@gmail.com and Guest ---")
    print(f"Test Recipient Configured: {settings.TEST_EMAIL_RECIPIENT}")
    assert settings.TEST_EMAIL_RECIPIENT == "darkgaming48w@gmail.com"

    # Simulated dispatch call
    await dispatch_resort_email(
        guest_email="john.doe@email.com",
        subject="Test Notification – Smart Resort 360",
        html_content="<p>Test content</p>"
    )
    print("✓ Dispatch executed without exceptions")

def main():
    test_template_generation()
    asyncio.run(test_dispatch())
    print("\n==========================================")
    print("ALL EMAIL SYSTEM SMOKE TESTS PASSED!")
    print("==========================================")

if __name__ == "__main__":
    main()
