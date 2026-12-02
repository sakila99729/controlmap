import { NextRequest, NextResponse } from 'next/server';
import { scalePadSyncService } from '@/services/scalepad-sync.service';

/**
 * POST /api/sync
 * Manually triggers a ScalePad data synchronization.
 * Supports an optional organizationId query parameter or request body:
 * - /api/sync (syncs all active organizations)
 * - /api/sync?organizationId=1 (syncs only organization 1)
 */
export async function POST(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    let organizationId = searchParams.get('organizationId') || searchParams.get('orgId');

    if (!organizationId) {
      try {
        const body = await req.json();
        organizationId = body?.organizationId || body?.orgId || null;
      } catch {
        // Body is optional
      }
    }

    const result = await scalePadSyncService.sync(organizationId);
    return NextResponse.json(result, { status: 200 });
  } catch (error: any) {
    console.error('ScalePad Manual Sync Error:', error);
    return NextResponse.json(
      {
        success: false,
        message: error?.message || 'Failed to synchronize with ScalePad',
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/sync
 * Allows manual sync trigger or deduplication cleanup via GET.
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const organizationId = searchParams.get('organizationId') || searchParams.get('orgId');
    const cleanDuplicates = searchParams.get('clean') === 'true';

    if (cleanDuplicates) {
      const cleanResult = await scalePadSyncService.deduplicateExistingData();
      return NextResponse.json({
        success: true,
        message: 'Deduplicated existing records successfully.',
        cleanResult,
      });
    }

    const result = await scalePadSyncService.sync(organizationId);
    return NextResponse.json(result, { status: 200 });
  } catch (error: any) {
    console.error('ScalePad Sync Error:', error);
    return NextResponse.json(
      {
        success: false,
        message: error?.message || 'Failed to synchronize with ScalePad',
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
