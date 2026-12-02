/**
 * Role Controller
 * File: src/controllers/role.controller.ts
 */

import { NextRequest, NextResponse } from 'next/server';
import { roleService } from '../services/role.service';

export class RoleController {
  /**
   * Handle GET /api/roles
   */
  async getAll(req?: Request | NextRequest): Promise<NextResponse> {
    try {
      const roles = await roleService.getAllRoles();
      return NextResponse.json(
        {
          success: true,
          data: roles,
        },
        { status: 200 }
      );
    } catch (error: any) {
      console.error('Error fetching roles:', error);
      return NextResponse.json(
        {
          success: false,
          error: 'Internal Server Error',
          message: error?.message || 'Failed to fetch roles',
        },
        { status: 500 }
      );
    }
  }
}

export const roleController = new RoleController();
