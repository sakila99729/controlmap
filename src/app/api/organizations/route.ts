import { NextRequest } from 'next/server';
import { organizationController } from '@/controllers/organization.controller';

export async function GET(req: NextRequest) {
  return organizationController.getAll(req);
}

export async function POST(req: NextRequest) {
  return organizationController.create(req);
}
