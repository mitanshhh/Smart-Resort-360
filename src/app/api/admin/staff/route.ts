import { NextRequest, NextResponse } from 'next/server';
import { validateStaffSession } from '@/lib/auth/staff';
import { successResponse, errorResponse } from '@/lib/validation/schemas';
import { memoryStore, persistStore } from '@/lib/db/store';
import { queryNeon } from '@/lib/db/neon';

export async function GET() {
  const staff = await validateStaffSession();
  if (!staff) {
    return NextResponse.json(
      errorResponse('UNAUTHORIZED', 'Staff session required', undefined, 401),
      { status: 401 }
    );
  }

  return NextResponse.json(
    successResponse({
      staffMembers: memoryStore.staffMembers || [],
    })
  );
}

export async function POST(request: NextRequest) {
  const staff = await validateStaffSession();
  if (!staff) {
    return NextResponse.json(
      errorResponse('UNAUTHORIZED', 'Staff session required', undefined, 401),
      { status: 401 }
    );
  }

  const body = await request.json().catch(() => ({}));
  const { name, department, email, phone, role } = body;

  if (!name || !department) {
    return NextResponse.json(
      errorResponse('VALIDATION_ERROR', 'Name and Department are required', undefined, 400),
      { status: 400 }
    );
  }

  const newStaffId = `usr_${department.toLowerCase().slice(0, 2)}_${Date.now()}`;
  const newStaff = {
    id: newStaffId,
    name: name.trim(),
    email: email ? email.trim() : `${name.toLowerCase().replace(/\s+/g, '.')}@paradiseresort.com`,
    phone: phone ? phone.trim() : '+91-98765-0000',
    department: department.toUpperCase() as any,
    role: role ? role.trim() : `${department.charAt(0).toUpperCase() + department.slice(1).toLowerCase()} Specialist`,
    createdAt: new Date().toISOString(),
  };

  if (!memoryStore.staffMembers) {
    memoryStore.staffMembers = [];
  }

  memoryStore.staffMembers.push(newStaff);
  persistStore();

  // Async sync to Neon DB (create user and staff profile)
  queryNeon(`
    INSERT INTO "User" ("id", "email", "passwordHash", "role", "createdAt", "updatedAt")
    VALUES ($1, $2, 'demo-hash', $3, NOW(), NOW())
    ON CONFLICT DO NOTHING
  `, [newStaff.id, newStaff.email, newStaff.department]).catch(() => {});

  queryNeon(`
    INSERT INTO "StaffProfile" ("id", "userId", "name", "department", "phone", "createdAt", "updatedAt")
    VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
    ON CONFLICT DO NOTHING
  `, [`prof_${newStaff.id}`, newStaff.id, newStaff.name, newStaff.department, newStaff.phone]).catch(() => {});

  return NextResponse.json(
    successResponse({
      message: `Staff member ${newStaff.name} registered successfully.`,
      staff: newStaff,
    })
  );
}
