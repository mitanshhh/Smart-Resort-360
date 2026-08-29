import { NextRequest, NextResponse } from 'next/server';
import { generateRevenueIntelligence } from '@/lib/ai/revenue-engine';
import { successResponse, errorResponse } from '@/lib/validation/schemas';

export const dynamic = 'force-dynamic';

export async function GET(_req: NextRequest) {
  try {
    const metrics = generateRevenueIntelligence();
    return NextResponse.json(successResponse(metrics));
  } catch (error: any) {
    console.error('Error generating revenue intelligence:', error);
    return NextResponse.json(
      errorResponse('REVENUE_ERROR', 'Failed to generate revenue intelligence data', error?.message),
      { status: 500 }
    );
  }
}
