import { NextRequest, NextResponse } from 'next/server';
import { restockInventoryItem } from '@/lib/ai/inventory-optimizer';
import { successResponse, errorResponse } from '@/lib/validation/schemas';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { itemId, quantity } = body;

    if (!itemId || typeof quantity !== 'number' || quantity <= 0) {
      return NextResponse.json(
        errorResponse('INVALID_INPUT', 'itemId and a positive quantity are required'),
        { status: 400 }
      );
    }

    const result = restockInventoryItem(itemId, quantity);
    if (!result.success) {
      return NextResponse.json(errorResponse('NOT_FOUND', result.message), { status: 404 });
    }

    return NextResponse.json(successResponse(result));
  } catch (error: any) {
    console.error('Error executing inventory restock:', error);
    return NextResponse.json(
      errorResponse('RESTOCK_ERROR', 'Failed to execute restock order', error?.message),
      { status: 500 }
    );
  }
}
