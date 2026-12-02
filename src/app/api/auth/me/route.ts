import { NextRequest } from 'next/server';
import { authController } from '@/controllers/auth.controller';

export async function GET(req: NextRequest) {
  return authController.getMe(req);
}
