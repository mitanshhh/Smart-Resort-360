import { NextRequest, NextResponse } from 'next/server';
import { applyDynamicRates } from '@/lib/ai/revenue-engine';
import { successResponse, errorResponse } from '@/lib/validation/schemas';
import { prisma, isPrismaAvailable } from '@/lib/db/prisma';
import { persistStore } from '@/lib/db/store';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rateMap = body?.rates;

    if (!rateMap || typeof rateMap !== 'object') {
      return NextResponse.json(
        errorResponse('INVALID_PAYLOAD', 'Rates object mapping roomType to new price is required'),
        { status: 400 }
      );
    }

    const result = applyDynamicRates(rateMap);
    persistStore();

    // If Prisma is available, also update in DB
    if (await isPrismaAvailable()) {
      try {
        for (const [roomType, price] of Object.entries(rateMap)) {
          await prisma.room.updateMany({
            where: { type: roomType as any },
            data: { basePrice: Number(price) },
          });
        }
      } catch (err) {
        console.warn('[Prisma Sync Warning] Failed updating room rates in DB:', err);
      }
    }

    return NextResponse.json(
      successResponse({
        message: `Successfully applied dynamic pricing to ${result.updatedCount} room categories.`,
        updatedCount: result.updatedCount,
        updatedRooms: result.updatedRooms,
      })
    );
  } catch (error: any) {
    console.error('Error applying dynamic rates:', error);
    return NextResponse.json(
      errorResponse('APPLY_RATES_ERROR', 'Failed to apply dynamic rates', error?.message),
      { status: 500 }
    );
  }
}
