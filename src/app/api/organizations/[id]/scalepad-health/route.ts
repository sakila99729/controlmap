import { NextRequest } from 'next/server';
import { organizationController } from '@/controllers/organization.controller';

/**
 * Next.js 16 Route Handler for /api/organizations/[id]/scalepad-health
 *
 * NOTE: In Next.js 15+, dynamic route parameters are provided as a Promise
 * within the context object. They must be awaited before accessing properties like id.
 */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const params = await context.params;
  return organizationController.getScalePadHealth(req, { params });
}
