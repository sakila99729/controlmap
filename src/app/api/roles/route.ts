import { NextRequest } from 'next/server';
import { roleController } from '@/controllers/role.controller';

export async function GET(req: NextRequest) {
  return roleController.getAll(req);
}
