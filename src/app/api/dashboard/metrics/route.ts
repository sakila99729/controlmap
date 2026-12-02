import { NextRequest } from 'next/server';
import { dashboardMetricsController } from '@/controllers/dashboard-metrics.controller';

export async function GET(req: NextRequest) {
  return dashboardMetricsController.getMetrics(req);
}
