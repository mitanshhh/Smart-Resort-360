import asyncio
import logging
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from typing import Optional, List, Dict, Any

from app.core.config import settings

logger = logging.getLogger("email_service")

# Base Dark-Themed Email Layout matching the mobile reference UI
def render_email_container(
    headline: str,
    guest_name: str,
    intro_text: str,
    inner_card_html: str,
    footer_note: Optional[str] = None,
    action_button: Optional[Dict[str, str]] = None
) -> str:
    """
    Renders an email in a modern dark luxury theme matching the reference screenshot:
    - Deep dark outer background (#0b0f19)
    - Card container (#111827) with rounded corners and subtle border (#1f293d)
    - Emerald/Teal gradient header banner
    - Clean typography, muted uppercase labels (#94a3b8), emerald accent values (#10b981)
    - Inner elevated dark card (#1e293b)
    """
    action_btn_html = ""
    if action_button:
        btn_text = action_button.get("text", "View Details")
        btn_url = action_button.get("url", "#")
        action_btn_html = f"""
        <div style="margin-top: 24px; text-align: center;">
            <a href="{btn_url}" style="display: inline-block; background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: #ffffff; text-decoration: none; font-weight: 600; font-size: 15px; padding: 13px 28px; border-radius: 10px; box-shadow: 0 4px 14px rgba(16, 185, 129, 0.35); letter-spacing: 0.3px;">
                {btn_text}
            </a>
        </div>
        """

    footer_note_html = ""
    if footer_note:
        footer_note_html = f"""
        <p style="margin-top: 20px; font-size: 13px; color: #94a3b8; line-height: 1.5;">
            {footer_note}
        </p>
        """

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{headline}</title>
</head>
<body style="margin: 0; padding: 24px 12px; background-color: #0b0f19; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #e2e8f0;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" align="center">
        <tr>
            <td align="center">
                <!-- Outer Card (560px max width) -->
                <table role="presentation" width="100%" style="max-width: 560px; background-color: #111827; border: 1px solid #1f293d; border-radius: 16px; overflow: hidden; box-shadow: 0 20px 30px rgba(0,0,0,0.5);" cellspacing="0" cellpadding="0" border="0">
                    
                    <!-- Header Banner: Emerald to Teal Gradient -->
                    <tr>
                        <td style="background: linear-gradient(135deg, #059669 0%, #10b981 50%, #0d9488 100%); padding: 24px 20px; text-align: center;">
                            <div style="font-size: 22px; font-weight: 800; color: #ffffff; letter-spacing: 0.5px; display: flex; align-items: center; justify-content: center; gap: 8px;">
                                ✦ Smart Resort 360
                            </div>
                            <div style="font-size: 13px; color: #d1fae5; font-weight: 500; margin-top: 4px; letter-spacing: 0.4px;">
                                Celestial Resort • Luxury In-Room Concierge
                            </div>
                        </td>
                    </tr>

                    <!-- Body Content -->
                    <tr>
                        <td style="padding: 28px 24px;">
                            <h2 style="margin: 0 0 16px 0; font-size: 18px; font-weight: 700; color: #f8fafc;">
                                Dear <span style="color: #ffffff;">{guest_name}</span>,
                            </h2>

                            <p style="margin: 0 0 20px 0; font-size: 14px; line-height: 1.6; color: #cbd5e1;">
                                {intro_text}
                            </p>

                            <!-- Inner Dark Slate Detail Card -->
                            <div style="background-color: #1a2236; border: 1px solid #28354f; border-radius: 12px; padding: 20px; margin-bottom: 20px;">
                                {inner_card_html}
                            </div>

                            {footer_note_html}
                            {action_btn_html}

                            <!-- Divider -->
                            <hr style="border: none; border-top: 1px solid #1f293d; margin: 28px 0 20px 0;" />

                            <!-- Email Footer -->
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                                <tr>
                                    <td align="center" style="font-size: 12px; color: #64748b; line-height: 1.6;">
                                        <div>Celestial Resort & Spa • Smart Resort 360</div>
                                        <div style="margin: 4px 0;">This is an automated notification. Please do not reply directly to this email.</div>
                                        <div>
                                            <a href="{settings.FRONTEND_URL}/guest/room" style="color: #10b981; text-decoration: none; font-weight: 600;">Contact Front Desk</a>
                                            &nbsp;•&nbsp;
                                            <a href="{settings.FRONTEND_URL}" style="color: #10b981; text-decoration: none; font-weight: 600;">Guest Portal</a>
                                        </div>
                                    </td>
                                </tr>
                            </table>

                        </td>
                    </tr>

                </table>
            </td>
        </tr>
    </table>
</body>
</html>
"""


def format_detail_row(label: str, value: str, is_highlight: bool = False, extra_style: str = "") -> str:
    val_color = "#10b981" if is_highlight else "#f8fafc"
    return f"""
    <div style="margin-bottom: 12px; {extra_style}">
        <div style="font-size: 10px; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 3px;">
            {label}
        </div>
        <div style="font-size: 14px; font-weight: 600; color: {val_color}; line-height: 1.4;">
            {value}
        </div>
    </div>
    """


# =========================================================================
# TEMPLATE 1: OTP Code (QR Scan & Resend OTP)
# =========================================================================
def render_otp_email(
    guest_name: str = "Valued Guest",
    room_number: str = "101",
    otp_code: str = "123456",
    expiry_minutes: int = 5
) -> str:
    intro = f"Your digital room access verification code for <strong>Room {room_number}</strong> has been generated:"

    inner_card = f"""
    {format_detail_row("REQUEST TYPE", "In-Room Guest Verification", is_highlight=True)}
    {format_detail_row("ROOM", f"Suite / Room {room_number}")}
    
    <div style="margin: 16px 0; padding: 14px; background-color: #0b1120; border: 1px dashed #10b981; border-radius: 10px; text-align: center;">
        <div style="font-size: 11px; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 6px;">
            Your 6-Digit Verification Code
        </div>
        <div style="font-size: 32px; font-weight: 800; color: #10b981; font-family: 'Courier New', Courier, monospace; letter-spacing: 8px;">
            {otp_code}
        </div>
        <div style="font-size: 11px; color: #f59e0b; margin-top: 6px; font-weight: 500;">
            ⏳ Code expires in {expiry_minutes} minutes
        </div>
    </div>

    {format_detail_row("DETAILS", "Enter this code on your mobile device or click ⚡ 1-Click Fast Unlock to activate digital keyless entry and in-room concierge controls.")}
    """

    footer_note = "Demo Access: You can use this code (123456) to instantly verify and unlock Room " + str(room_number) + "."

    action_btn = {
        "text": f"Unlock Room {room_number}",
        "url": f"{settings.FRONTEND_URL}/r/{room_number}"
    }

    return render_email_container(
        headline=f"Your Verification Code – Room {room_number} – Smart Resort 360",
        guest_name=guest_name,
        intro_text=intro,
        inner_card_html=inner_card,
        footer_note=footer_note,
        action_button=action_btn
    )


# =========================================================================
# TEMPLATE 2: WELCOME (Guest OTP Verified / In-Room Unlock)
# =========================================================================
def render_welcome_email(
    guest_name: str = "Valued Guest",
    room_number: str = "101",
    wifi_ssid: str = "CelestialResort_Guest_HighSpeed",
    wifi_password: str = "LuxuryStay2026!",
    check_out_time: str = "11:00 AM"
) -> str:
    intro = f"Welcome to <strong>Room {room_number}</strong>! Your digital in-room session is now verified and active. Enjoy complete touchless controls throughout your stay:"

    inner_card = f"""
    {format_detail_row("SUITE ACCESS", f"Room {room_number} • Unlocked & Active", is_highlight=True)}
    
    <div style="margin: 14px 0; padding: 14px; background-color: #0b1120; border: 1px solid #1e293b; border-radius: 8px;">
        <div style="font-size: 11px; font-weight: 700; color: #38bdf8; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 6px;">
            📶 High-Speed In-Room Wi-Fi
        </div>
        <div style="font-size: 13px; color: #cbd5e1; margin-bottom: 4px;">
            <strong>Network (SSID):</strong> <code style="color: #10b981; background: #1e293b; padding: 2px 6px; border-radius: 4px;">{wifi_ssid}</code>
        </div>
        <div style="font-size: 13px; color: #cbd5e1;">
            <strong>Password:</strong> <code style="color: #10b981; background: #1e293b; padding: 2px 6px; border-radius: 4px;">{wifi_password}</code>
        </div>
        <div style="font-size: 11px; color: #94a3b8; margin-top: 6px;">
            Speed: 500 Mbps Dedicated Luxury Fiber
        </div>
    </div>

    {format_detail_row("CONCIERGE AMENITIES", "• 24/7 AI Voice & Chat In-Room Concierge<br>• Touchless In-Room Dining & Bar Orders<br>• Housekeeping, Fresh Towels & Luggage Assistance<br>• Coastal Tours, Catamaran Cruises & Bicycle Hire")}
    {format_detail_row("CHECK-OUT TIME", f"Scheduled for {check_out_time}")}
    """

    footer_note = "Your digital concierge dashboard is available 24/7 directly from your mobile browser without installing any apps."

    action_btn = {
        "text": "Open Concierge Dashboard",
        "url": f"{settings.FRONTEND_URL}/guest/room"
    }

    return render_email_container(
        headline=f"Welcome to Room {room_number} – Smart Resort 360",
        guest_name=guest_name,
        intro_text=intro,
        inner_card_html=inner_card,
        footer_note=footer_note,
        action_button=action_btn
    )


# =========================================================================
# TEMPLATE 3: BOOKING CONFIRMED (Admin or Direct Reservation)
# =========================================================================
def render_booking_confirmed_email(
    guest_name: str = "Valued Guest",
    booking_id: str = "bkg_101_demo",
    room_number: str = "101",
    room_type: str = "DELUXE SUITE",
    check_in_str: str = "Today at 3:00 PM",
    check_out_str: str = "Sep 09, 2026 at 11:00 AM",
    total_amount: float = 29400.0,
    currency: str = "INR"
) -> str:
    intro = f"Your reservation at <strong>Celestial Resort & Spa</strong> is officially confirmed! Here are the details of your upcoming luxury stay:"

    curr_symbol = "₹" if currency.upper() in ["INR", "RS"] else "$"

    inner_card = f"""
    {format_detail_row("BOOKING REFERENCE", f"#{booking_id.upper()}", is_highlight=True)}
    {format_detail_row("ROOM ASSIGNED", f"Room {room_number} • {room_type.upper()}")}
    
    <div style="display: flex; gap: 12px; margin-bottom: 12px;">
        <div style="flex: 1;">
            {format_detail_row("CHECK-IN", check_in_str)}
        </div>
        <div style="flex: 1;">
            {format_detail_row("CHECK-OUT", check_out_str)}
        </div>
    </div>

    {format_detail_row("TOTAL RESERVATION VALUE", f"{curr_symbol} {total_amount:,.2f}", is_highlight=True)}
    {format_detail_row("FAST CHECK-IN", "Upon arrival at the resort, simply scan the in-room QR or use the pass link below for instant touchless keyless check-in.")}
    """

    footer_note = "Need airport pickup or private chauffeur service? Reply to this email or request transport via the guest portal."

    action_btn = {
        "text": "View In-Room Digital Pass",
        "url": f"{settings.FRONTEND_URL}/r/{room_number}"
    }

    return render_email_container(
        headline=f"Booking Confirmed – Room {room_number} – Smart Resort 360",
        guest_name=guest_name,
        intro_text=intro,
        inner_card_html=inner_card,
        footer_note=footer_note,
        action_button=action_btn
    )


# =========================================================================
# TEMPLATE 4: CHECKOUT INVOICE & FEEDBACK
# =========================================================================
def render_checkout_invoice_email(
    guest_name: str = "Valued Guest",
    booking_id: str = "bkg_101_demo",
    room_number: str = "101",
    bill_summary: Optional[Dict[str, Any]] = None,
    farewell_note: Optional[str] = None,
    feedback_url: str = "https://tally.so/r/rj4oXM"
) -> str:
    intro = f"Your checkout from <strong>Room {room_number}</strong> has been successfully processed. Thank you for choosing Celestial Resort & Spa — we hope you enjoyed your luxury stay!"

    if not bill_summary:
        bill_summary = {
            "room_charges": "₹ 25,000.00",
            "services_total": "₹ 4,400.00",
            "tax_service": "₹ 5,292.00",
            "grand_total": "₹ 34,692.00"
        }

    farewell = farewell_note or "We look forward to welcoming you back to our shores soon."

    inner_card = f"""
    {format_detail_row("INVOICE REFERENCE", f"Invoice #{booking_id.upper()}", is_highlight=True)}
    {format_detail_row("ROOM", f"Room {room_number}")}
    
    <div style="margin: 14px 0; padding: 12px 14px; background-color: #0b1120; border-radius: 8px; border: 1px solid #1e293b;">
        <div style="font-size: 11px; font-weight: 700; color: #94a3b8; text-transform: uppercase; margin-bottom: 8px;">
            Statement Summary
        </div>
        <div style="display: flex; justify-content: space-between; font-size: 13px; color: #cbd5e1; margin-bottom: 4px;">
            <span>Room Accommodation:</span>
            <strong>{bill_summary.get('room_charges', '₹ 25,000.00')}</strong>
        </div>
        <div style="display: flex; justify-content: space-between; font-size: 13px; color: #cbd5e1; margin-bottom: 4px;">
            <span>Dining & Resort Services:</span>
            <strong>{bill_summary.get('services_total', '₹ 0.00')}</strong>
        </div>
        <div style="display: flex; justify-content: space-between; font-size: 13px; color: #cbd5e1; margin-bottom: 6px;">
            <span>Taxes & Service Charge:</span>
            <strong>{bill_summary.get('tax_service', '₹ 0.00')}</strong>
        </div>
        <div style="border-top: 1px solid #28354f; margin: 6px 0; padding-top: 6px; display: flex; justify-content: space-between; font-size: 15px; font-weight: 700; color: #10b981;">
            <span>Total Settled:</span>
            <span>{bill_summary.get('grand_total', '₹ 25,000.00')}</span>
        </div>
    </div>

    {format_detail_row("DEPARTURE NOTE", farewell)}
    
    <!-- Feedback Box with Tally Survey Link -->
    <div style="margin-top: 18px; padding: 16px; background-color: #0d1e2e; border: 1px solid #0284c7; border-radius: 10px; text-align: center;">
        <div style="font-size: 12px; font-weight: 700; color: #38bdf8; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 6px;">
            ✨ We Value Your Feedback
        </div>
        <div style="font-size: 13px; color: #e2e8f0; line-height: 1.5; margin-bottom: 12px;">
            Please take a quick moment to share your experience with us:
        </div>
        <a href="{feedback_url}" style="display: inline-block; background-color: #0284c7; color: #ffffff; text-decoration: none; font-weight: 700; font-size: 14px; padding: 10px 22px; border-radius: 8px;">
            ⭐ Share Your Experience
        </a>
        <div style="margin-top: 8px; font-size: 11px; color: #94a3b8;">
            Direct link: <a href="{feedback_url}" style="color: #38bdf8; text-decoration: underline;">{feedback_url}</a>
        </div>
    </div>
    """

    return render_email_container(
        headline=f"Thank You for Staying with Us – Final Invoice #{booking_id} – Smart Resort 360",
        guest_name=guest_name,
        intro_text=intro,
        inner_card_html=inner_card,
        footer_note="A PDF copy of this receipt has also been archived to your folio record.",
        action_button=None
    )


# =========================================================================
# ASYNC SMTP DISPATCHER
# =========================================================================
def _send_smtp_sync(recipients: List[str], subject: str, html_content: str):
    """
    Synchronous SMTP sending executed inside a worker thread to keep FastAPI fast and non-blocking.
    """
    host = (settings.SMTP_HOST or "").strip()
    port = int(settings.SMTP_PORT or 587)
    user = (settings.SMTP_USER or "").strip()
    password = (settings.SMTP_PASSWORD or "").replace(" ", "").strip()
    from_addr = (settings.EMAIL_FROM or "").strip() or "Smart Resort 360 <noreply@resort.com>"

    # 1. Clean and deduplicate recipients
    clean_recipients = []
    for r in recipients:
        if r and "@" in r and "." in r:
            cleaned = r.strip()
            if cleaned not in clean_recipients:
                clean_recipients.append(cleaned)

    if not clean_recipients:
        logger.warning("[EMAIL_SERVICE] No valid recipient addresses provided. Skipping send.")
        return

    logger.info(f"[EMAIL_SERVICE] Preparing dispatch for '{subject}' to: {clean_recipients}")

    # If no SMTP host is configured, log simulated delivery and return gracefully
    if not host:
        print(f"\n[EMAIL_SERVICE (DEV MOCK DISPATCH)]")
        print(f"To: {', '.join(clean_recipients)}")
        print(f"Subject: {subject}")
        print(f"SMTP not configured in .env (SMTP_HOST is empty). Email generated successfully in dark UI theme.")
        print(f"Preview Link: {settings.FRONTEND_URL}/guest/room\n")
        return

    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = from_addr
        msg["To"] = ", ".join(clean_recipients)

        # Plain text fallback
        plain_text = f"{subject}\n\nThis notification is formatted in rich HTML. Please enable HTML email viewing."
        msg.attach(MIMEText(plain_text, "plain", "utf-8"))
        msg.attach(MIMEText(html_content, "html", "utf-8"))

        if port == 465:
            server = smtplib.SMTP_SSL(host, port, timeout=15)
        else:
            server = smtplib.SMTP(host, port, timeout=15)
            server.ehlo()
            try:
                server.starttls()
                server.ehlo()
            except Exception as tls_err:
                logger.debug(f"[EMAIL_SERVICE] STARTTLS notice: {tls_err}")

        if user and password:
            server.login(user, password)

        server.sendmail(from_addr, clean_recipients, msg.as_string())
        server.quit()
        logger.info(f"[EMAIL_SERVICE] Successfully delivered '{subject}' to {clean_recipients}")
        print(f"[EMAIL_SERVICE] SUCCESS: Delivered '{subject}' to {clean_recipients}")

    except Exception as e:
        logger.error(f"[EMAIL_SERVICE] Delivery error to {clean_recipients}: {e}")
        print(f"[EMAIL_SERVICE] NOTICE: Could not deliver email via SMTP ({e}). Fallback logged cleanly.")


async def dispatch_resort_email(
    guest_email: Optional[str],
    subject: str,
    html_content: str
):
    """
    Asynchronously delivers email notifications to both the guest's email and
    the test mailbox darkgaming48w@gmail.com, ensuring real inbox testing is seamless.
    """
    recipients = []
    
    # 1. Add primary test inbox
    test_email = (settings.TEST_EMAIL_RECIPIENT or "darkgaming48w@gmail.com").strip()
    if test_email:
        recipients.append(test_email)

    # 2. Add guest's registered email if provided
    if guest_email and "@" in guest_email:
        recipients.append(guest_email.strip())

    # Execute sending in background thread
    try:
        await asyncio.to_thread(_send_smtp_sync, recipients, subject, html_content)
    except Exception as err:
        logger.error(f"[EMAIL_SERVICE] Async dispatch error: {err}")
