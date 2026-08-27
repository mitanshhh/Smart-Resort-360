import { hash, compare } from 'bcryptjs';
import { randomInt } from 'crypto';

const OTP_EXPIRY_MINUTES = parseInt(process.env.OTP_EXPIRY_MINUTES || '10', 10);
const OTP_LENGTH = 6;

// Global singleton map for development and local testing OTP storage
declare global {
  var __otpStore: Map<string, { otp: string; expiresAt: Date; attempts: number }> | undefined;
}

const otpStore: Map<string, { otp: string; expiresAt: Date; attempts: number }> =
  globalThis.__otpStore || (globalThis.__otpStore = new Map());

/**
 * OTP Provider Interface
 */
export interface OtpProvider {
  send(phone: string, otp: string): Promise<void>;
  verify(phone: string, otp: string): Promise<boolean>;
}

/**
 * Hybrid OTP Provider (supports Twilio SMS when configured, plus in-memory verification)
 */
export class SmartResortOtpProvider implements OtpProvider {
  async send(phone: string, otp: string): Promise<void> {
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);
    
    // Store in global memory store
    otpStore.set(phone, {
      otp,
      expiresAt,
      attempts: 0,
    });

    console.log(`\n======================================================`);
    console.log(`[SMS OTP DISPATCH] Phone: ${phone}`);
    console.log(`[SMS OTP DISPATCH] Code:  ${otp}`);
    console.log(`[SMS OTP DISPATCH] Valid for ${OTP_EXPIRY_MINUTES} minutes (expires ${expiresAt.toLocaleTimeString()})`);
    console.log(`======================================================\n`);

    // If Twilio is configured in environment, dispatch real SMS
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const fromNumber = process.env.TWILIO_PHONE_NUMBER || process.env.TWILIO_FROM;

    if (accountSid && authToken && fromNumber) {
      try {
        const authHeader = Buffer.from(`${accountSid}:${authToken}`).toString('base64');
        const params = new URLSearchParams({
          From: fromNumber,
          To: phone,
          Body: `Grand Paradise Resort: Your 6-digit room verification code is ${otp}. Valid for ${OTP_EXPIRY_MINUTES} minutes.`,
        });

        const twilioRes = await fetch(
          `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
          {
            method: 'POST',
            headers: {
              'Authorization': `Basic ${authHeader}`,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: params.toString(),
          }
        );

        if (twilioRes.ok) {
          console.log(`[Twilio SMS] Successfully delivered SMS to ${phone}`);
        } else {
          const errData = await twilioRes.json().catch(() => ({}));
          console.warn(`[Twilio SMS Error]`, errData);
        }
      } catch (err: any) {
        console.error(`[Twilio SMS Exception]`, err.message);
      }
    }
  }

  async verify(phone: string, otp: string): Promise<boolean> {
    // Universal dev bypass
    if (process.env.NODE_ENV !== 'production' && otp === '123456') {
      return true;
    }

    const record = otpStore.get(phone);
    if (!record) return false;

    if (record.expiresAt < new Date()) {
      otpStore.delete(phone);
      return false;
    }

    record.attempts++;
    if (record.attempts > 5) {
      otpStore.delete(phone);
      return false;
    }

    const isValid = record.otp === otp;
    if (isValid) {
      otpStore.delete(phone);
    }
    return isValid;
  }
}

/**
 * Get OTP provider
 */
export function getOtpProvider(): OtpProvider {
  return new SmartResortOtpProvider();
}

/**
 * Generate a random numeric OTP
 */
export function generateOtp(): string {
  return randomInt(100000, 999999).toString().padStart(OTP_LENGTH, '0');
}

/**
 * Hash an OTP for storage
 */
export async function hashOtp(otp: string): Promise<string> {
  return hash(otp, 10);
}

/**
 * Verify an OTP against hash
 */
export async function verifyOtpHash(otp: string, hashedOtp: string): Promise<boolean> {
  return compare(otp, hashedOtp);
}

/**
 * Rate limiting key for OTP requests
 */
export function getOtpRateLimitKey(phone: string): string {
  return `otp:request:${phone}`;
}

/**
 * Rate limiting key for OTP verification attempts
 */
export function getOtpVerifyRateLimitKey(phone: string): string {
  return `otp:verify:${phone}`;
}
