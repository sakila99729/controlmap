import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { RegisterSchema, LoginSchema } from '../dto/auth.dto';
import { authService, AuthServiceError } from '../services/auth.service';
import { setAuthCookie, extractTokenFromRequest } from '../lib/auth';

export class AuthController {
  /**
   * Handle POST /api/auth/register
   */
  async register(req: Request | NextRequest): Promise<NextResponse> {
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

      const validatedData = RegisterSchema.parse(body);
      const result = await authService.register(validatedData);

      const response = NextResponse.json(
        {
          success: true,
          message: 'User registered successfully',
          data: result,
        },
        { status: 201 }
      );

      // Attach secure HTTP-Only cookie auth_token
      setAuthCookie(response, result.token);

      return response;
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

      if (error instanceof AuthServiceError) {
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

      console.error('Unhandled error during user registration:', error);
      return NextResponse.json(
        {
          success: false,
          error: 'Internal server error',
          message: 'An unexpected internal error occurred',
        },
        { status: 500 }
      );
    }
  }

  /**
   * Handle POST /api/auth/login
   */
  async login(req: Request | NextRequest): Promise<NextResponse> {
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

      const validatedData = LoginSchema.parse(body);
      const result = await authService.login(validatedData);

      const response = NextResponse.json(
        {
          success: true,
          message: 'Login successful',
          data: result,
        },
        { status: 200 }
      );

      // Attach secure HTTP-Only cookie auth_token
      setAuthCookie(response, result.token);

      return response;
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

      if (error instanceof AuthServiceError) {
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

      console.error('Unhandled error during user login:', error);
      return NextResponse.json(
        {
          success: false,
          error: 'Internal server error',
          message: 'An unexpected internal error occurred',
        },
        { status: 500 }
      );
    }
  }

  /**
   * Handle GET /api/auth/me
   */
  async getMe(req: Request | NextRequest): Promise<NextResponse> {
    try {
      const token = extractTokenFromRequest(req);
      if (!token) {
        return NextResponse.json(
          {
            success: false,
            error: 'Unauthorized',
            message: 'Authentication token missing',
          },
          { status: 401 }
        );
      }

      const result = await authService.getMe(token);

      return NextResponse.json(
        {
          success: true,
          data: result,
        },
        { status: 200 }
      );
    } catch (error: any) {
      if (error instanceof AuthServiceError) {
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

      console.error('Unhandled error during profile resolution:', error);
      return NextResponse.json(
        {
          success: false,
          error: 'Internal server error',
          message: 'An unexpected internal error occurred',
        },
        { status: 500 }
      );
    }
  }
}

export const authController = new AuthController();
