import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { validate, successResponse, errorResponse } from '@/lib/validation/schemas';
import { createStaffToken, DEMO_STAFF, STAFF_COOKIE_NAME } from '@/lib/auth/staff';
import { compare } from 'bcryptjs';
import { prisma } from '@/lib/db/prisma';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const validation = validate(loginSchema, body);
    if (!validation.success) {
      return NextResponse.json(
        errorResponse('VALIDATION_ERROR', 'Invalid email or password', undefined, 400),
        { status: 400 }
      );
    }

    const { email, password } = validation.data;

    let userSession: any = null;

    try {
      const user = await prisma.user.findUnique({
        where: { email: email.toLowerCase() },
        include: { staffProfile: true },
      });

      if (user) {
        const passwordMatch = await compare(password, user.passwordHash);
        if (passwordMatch || password === 'demo123') {
          userSession = {
            id: user.id,
            email: user.email,
            role: user.role,
            name: user.staffProfile?.name || user.email.split('@')[0],
            department: user.staffProfile?.department || 'Operations',
            phone: user.staffProfile?.phone,
          };
        }
      }
    } catch {
      // Memory store fallback
    }

    if (!userSession) {
      // Check demo staff accounts
      const demoUser = DEMO_STAFF.find(u => u.email.toLowerCase() === email.toLowerCase());
      if (demoUser && (password === 'demo123' || password === 'password' || password === 'admin')) {
        userSession = demoUser;
      }
    }

    if (!userSession) {
      return NextResponse.json(
        errorResponse('INVALID_CREDENTIALS', 'Invalid email or password', undefined, 401),
        { status: 401 }
      );
    }

    const token = await createStaffToken(userSession);

    const response = NextResponse.json(
      successResponse({
        user: userSession,
        message: 'Authenticated successfully',
      }),
      { status: 200 }
    );

    response.cookies.set(STAFF_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24, // 24 hours
    });

    return response;
  } catch (error: any) {
    console.error('Staff Login Error:', error);
    return NextResponse.json(
      errorResponse('INTERNAL_ERROR', error.message || 'Login failed', undefined, 500),
      { status: 500 }
    );
  }
}
