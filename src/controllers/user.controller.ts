/**
 * User Controller
 * File: src/controllers/user.controller.ts
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { CreateUserSchema } from '../dto/user.dto';
import { userService, UserServiceError } from '../services/user.service';

export class UserController {
  /**
   * Handle GET /api/users
   */
  async getAll(req?: Request | NextRequest): Promise<NextResponse> {
    try {
      let organizationId: string | undefined;
      if (req && req.url) {
        try {
          const url = new URL(req.url);
          organizationId =
            url.searchParams.get('organizationId') ||
            url.searchParams.get('organization_id') ||
            undefined;
        } catch {
          // req.url may be relative in some mock environments
        }
      }

      const users = await userService.getAllUsers(organizationId);
      return NextResponse.json(
        {
          success: true,
          data: users,
        },
        { status: 200 }
      );
    } catch (error: any) {
      console.error('Error fetching users:', error);
      return NextResponse.json(
        {
          success: false,
          error: 'Internal Server Error',
          message: error?.message || 'Failed to fetch users',
        },
        { status: 500 }
      );
    }
  }

  /**
   * Handle POST /api/users
   */
  async create(req: Request | NextRequest): Promise<NextResponse> {
    try {
      let body: any;
      try {
        body = await req.json();
      } catch {
        return NextResponse.json(
          {
            success: false,
            error: 'Validation Error',
            message: 'Invalid JSON request body',
          },
          { status: 400 }
        );
      }

      if (!body || typeof body !== 'object') {
        return NextResponse.json(
          {
            success: false,
            error: 'Validation Error',
            message: 'Request body must be an object',
          },
          { status: 400 }
        );
      }

      const validatedData = CreateUserSchema.parse(body);
      const newUser = await userService.createUser(validatedData);

      return NextResponse.json(
        {
          success: true,
          message: 'User created successfully',
          data: newUser,
        },
        { status: 201 }
      );
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        const firstMessage = error.issues?.[0]?.message || 'Validation Error';
        return NextResponse.json(
          {
            success: false,
            error: 'Validation Error',
            message: firstMessage,
            details: error.issues,
          },
          { status: 400 }
        );
      }

      if (error instanceof UserServiceError) {
        return NextResponse.json(
          {
            success: false,
            error: error.errorType,
            message: error.message,
            ...(error.details && { details: error.details }),
          },
          { status: error.statusCode }
        );
      }

      console.error('Unhandled error during user creation:', error);
      return NextResponse.json(
        {
          success: false,
          error: 'Internal Server Error',
          message: error?.message || 'An unexpected internal error occurred',
        },
        { status: 500 }
      );
    }
  }
}

export const userController = new UserController();
