import { NextRequest, NextResponse } from 'next/server';
import { getInventoryIntelligence } from '@/lib/ai/inventory-optimizer';
import { successResponse, errorResponse } from '@/lib/validation/schemas';

export const dynamic = 'force-dynamic';

export async function GET(_req: NextRequest) {
  try {
    const data = getInventoryIntelligence();
    return NextResponse.json(successResponse(data));
  } catch (error: any) {
    console.error('Error fetching inventory intelligence:', error);
    return NextResponse.json(
      errorResponse('INVENTORY_ERROR', 'Failed to calculate inventory intelligence metrics', error?.message),
      { status: 500 }
    );
  }
}
