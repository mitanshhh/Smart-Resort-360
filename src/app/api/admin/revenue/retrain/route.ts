import { NextRequest, NextResponse } from 'next/server';
import { trainRevenueModel } from '@/lib/ai/revenue-engine';
import { successResponse, errorResponse } from '@/lib/validation/schemas';

export async function POST(_req: NextRequest) {
  try {
    const telemetry = trainRevenueModel('MANUAL');
    return NextResponse.json(successResponse({
      message: `Revenue engine model successfully retrained on latest booking conversions. Accuracy: ${telemetry.accuracyScore}%`,
      telemetry,
    }));
  } catch (error: any) {
    console.error('Error retraining revenue model:', error);
    return NextResponse.json(
      errorResponse('RETRAIN_ERROR', 'Failed to retrain revenue model', error?.message),
      { status: 500 }
    );
  }
}
