import { NextRequest, NextResponse } from 'next/server';
import { getStaffScheduleIntelligence } from '@/lib/ai/staff-forecaster';
import { successResponse, errorResponse } from '@/lib/validation/schemas';

export const dynamic = 'force-dynamic';

export async function GET(_req: NextRequest) {
  try {
    const data = getStaffScheduleIntelligence();
    return NextResponse.json(successResponse(data));
  } catch (error: any) {
    console.error('Error fetching staff schedule forecast:', error);
    return NextResponse.json(
      errorResponse('STAFF_FORECAST_ERROR', 'Failed to generate staff schedule forecast', error?.message),
      { status: 500 }
    );
  }
}
