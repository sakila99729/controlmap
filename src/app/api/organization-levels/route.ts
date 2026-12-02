import { NextRequest } from 'next/server';
import { organizationLevelController } from '@/controllers/organization-level.controller';

export async function GET(req: NextRequest) {
  return organizationLevelController.getAll(req);
}

export async function POST(req: NextRequest) {
  return organizationLevelController.create(req);
}
