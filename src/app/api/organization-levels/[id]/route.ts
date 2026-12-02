import { NextRequest } from 'next/server';
import { organizationLevelController } from '@/controllers/organization-level.controller';

/**
 * Next.js 16 Route Handler for /api/organization-levels/[id]
 *
 * NOTE: In Next.js 15+, dynamic route parameters are provided as a Promise
 * within the context object. They must be awaited before accessing properties like id.
 */
export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const params = await context.params;
  return organizationLevelController.update(req, { params });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const params = await context.params;
  return organizationLevelController.remove(req, { params });
}
