import { NextRequest } from 'next/server';
import { dashboardMetricsController } from '@/controllers/dashboard-metrics.controller';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const params = await context.params;
  return dashboardMetricsController.getMetricsByOrgId(req, { params });
}
