import { describe, it, expect } from 'vitest';
import { 
  phoneSchema, 
  roomCreateSchema, 
  serviceRequestCreateSchema, 
  requestOtpSchema,
  verifyOtpSchema
} from '@/lib/validation/schemas';

describe('Zod Validation Schemas', () => {
  describe('Phone Schema', () => {
    it('accepts and normalizes valid phone numbers', () => {
      expect(phoneSchema.safeParse('+1555200001').success).toBe(true);
      expect(phoneSchema.safeParse('+91 98765 43210').success).toBe(true);
      expect(phoneSchema.safeParse('1555200001').success).toBe(true);
    });

    it('rejects invalid non-phone formats', () => {
      expect(phoneSchema.safeParse('invalid-phone').success).toBe(false);
      expect(phoneSchema.safeParse('12').success).toBe(false); // too short
    });
  });

  describe('OTP Schemas', () => {
    it('validates requestOtp payload', () => {
      const valid = requestOtpSchema.safeParse({ phone: '+1555200001', roomCode: '101' });
      expect(valid.success).toBe(true);
    });

    it('validates verifyOtp payload', () => {
      const valid = verifyOtpSchema.safeParse({ phone: '+1555200001', otp: '123456', roomCode: '101' });
      expect(valid.success).toBe(true);

      const invalidOtp = verifyOtpSchema.safeParse({ phone: '+1555200001', otp: '12', roomCode: '101' });
      expect(invalidOtp.success).toBe(false);
    });
  });

  describe('Room Create Schema', () => {
    it('validates correct room creation', () => {
      const valid = roomCreateSchema.safeParse({
        number: '501',
        floor: 5,
        type: 'SUITE',
        capacity: 4,
        amenities: ['wifi', 'tv', 'ac'],
        basePrice: 899,
        description: 'Penthouse Ocean View',
        images: [],
      });
      expect(valid.success).toBe(true);
    });

    it('rejects invalid room types', () => {
      const invalid = roomCreateSchema.safeParse({
        number: '501',
        floor: 5,
        type: 'UNDERWATER_BUNGALOW', // not in enum
        capacity: 4,
      });
      expect(invalid.success).toBe(false);
    });
  });

  describe('Service Request Create Schema', () => {
    it('validates correct request creation', () => {
      const valid = serviceRequestCreateSchema.safeParse({
        type: 'HOUSEKEEPING',
        description: 'Need 2 extra luxury towels',
        priority: 'NORMAL',
      });
      expect(valid.success).toBe(true);
    });

    it('requires non-empty description', () => {
      const invalid = serviceRequestCreateSchema.safeParse({
        type: 'HOUSEKEEPING',
        description: '',
      });
      expect(invalid.success).toBe(false);
    });
  });
});
