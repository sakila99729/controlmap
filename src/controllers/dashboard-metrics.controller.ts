import { NextRequest, NextResponse } from 'next/server';
import { dashboardMetricsService } from '../services/dashboard-metrics.service';
import { DashboardMetricsQueryDto } from '../dto/dashboard-metrics.dto';

export class DashboardMetricsController {
  /**
   * Handles GET /api/dashboard/metrics?organizationId=...
   */
  async getMetrics(req: NextRequest): Promise<NextResponse> {
    try {
      const { searchParams } = new URL(req.url);
      const organizationId = searchParams.get('organizationId');

      const validation = DashboardMetricsQueryDto.safeParse({ organizationId });
      if (!validation.success) {
        return NextResponse.json(
          {
            success: false,
            error: 'Validation Error',
            details: validation.error.issues,
          },
          { status: 400 }
        );
      }

      const data = await dashboardMetricsService.getMetrics(validation.data.organizationId);
      return NextResponse.json(
        {
          success: true,
          data,
        },
        { status: 200 }
      );
    } catch (error: any) {
      if (error?.message === 'NOT_FOUND' || error?.message?.toLowerCase().includes('not found')) {
        return NextResponse.json(
          {
            success: false,
            error: 'Organization not found',
          },
          { status: 404 }
        );
      }
      console.error('Error in DashboardMetricsController.getMetrics:', error);
      return NextResponse.json(
        {
          success: false,
          error: error instanceof Error ? error.message : 'Internal server error',
        },
        { status: 500 }
      );
    }
  }

  /**
   * Handles GET /api/organizations/[id]/dashboard-metrics
   */
  async getMetricsByOrgId(
    req: NextRequest,
    { params }: { params: { id: string } }
  ): Promise<NextResponse> {
    try {
      const organizationId = params?.id;

      const validation = DashboardMetricsQueryDto.safeParse({ organizationId });
      if (!validation.success) {
        return NextResponse.json(
          {
            success: false,
            error: 'Validation Error',
            details: validation.error.issues,
          },
          { status: 400 }
        );
      }

      const data = await dashboardMetricsService.getMetrics(validation.data.organizationId);
      return NextResponse.json(
        {
          success: true,
          data,
        },
        { status: 200 }
      );
    } catch (error: any) {
      if (error?.message === 'NOT_FOUND' || error?.message?.toLowerCase().includes('not found')) {
        return NextResponse.json(
          {
            success: false,
            error: 'Organization not found',
          },
          { status: 404 }
        );
      }
      console.error('Error in DashboardMetricsController.getMetricsByOrgId:', error);
      return NextResponse.json(
        {
          success: false,
          error: error instanceof Error ? error.message : 'Internal server error',
        },
        { status: 500 }
      );
    }
  }
}

export const dashboardMetricsController = new DashboardMetricsController();
