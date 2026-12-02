import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { NextResponse, type NextRequest } from 'next/server';
import type {
  AuthTokenPayload,
  DecodedAuthToken,
  TokenErrorReason,
  TokenVerificationResult,
} from '../types/auth';

export type {
  AuthTokenPayload,
  DecodedAuthToken,
  TokenErrorReason,
  TokenVerificationResult,
};

// ==========================================
// 1. Password Security & Cryptography
// ==========================================

export const SALT_ROUNDS = 10;

/**
 * Pre-computed valid bcrypt hash using 10 salt rounds.
 * Evaluated during authentication when a user is not found to prevent
 * account enumeration timing attacks.
 */
export const DUMMY_HASH = '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

/**
 * Hashes a plaintext password using bcryptjs with 10 salt rounds.
 *
 * @param password - Plaintext password string to hash.
 * @returns Promise<string> - The resulting 60-character bcrypt hash.
 * @throws Error if password is null, empty, or not a string.
 */
export async function hashPassword(password: string): Promise<string> {
  if (!password || typeof password !== 'string') {
    throw new Error('Password must be a non-empty string');
  }

  return await bcrypt.hash(password, SALT_ROUNDS);
}

/**
 * Compares a candidate plaintext password against a stored bcrypt hash.
 * Defensively handles null, undefined, non-string, or malformed inputs
 * without throwing unhandled exceptions.
 *
 * @param password - Candidate plaintext password.
 * @param hash - Stored bcrypt hash string.
 * @returns Promise<boolean> - True if the password matches the hash, false otherwise.
 */
export async function comparePassword(password: string, hash: string): Promise<boolean> {
  if (!password || !hash || typeof password !== 'string' || typeof hash !== 'string') {
    return false;
  }

  try {
    return await bcrypt.compare(password, hash);
  } catch {
    // Gracefully catch malformed hashes (e.g. invalid salt headers or corrupted records)
    return false;
  }
}

// ==========================================
// 2. JWT & Session Token Handling
// ==========================================

export const AUTH_COOKIE_NAME = 'auth_token';
export const AUTH_COOKIE_MAX_AGE = 7 * 24 * 60 * 60; // 7 days in seconds (604,800s)

const DEV_FALLBACK_SECRET = 'controlmap-dev-insecure-jwt-secret-key-min-32-chars-2026';

/**
 * Retrieves the JWT signing secret from environment variables.
 * Falls back to a deterministic development secret with a warning if running in production.
 */
export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      console.warn(
        '⚠️ CRITICAL SECURITY WARNING: JWT_SECRET is not defined in production environment variables! Falling back to default secret.'
      );
    }
    return DEV_FALLBACK_SECRET;
  }
  return secret;
}

/**
 * Signs and generates a 7-day HS256 JSON Web Token.
 *
 * @param payload - Core identity and organization claims.
 * @returns string - The signed JWT string.
 */
export function signToken(payload: AuthTokenPayload): string {
  const secret = getJwtSecret();
  return jwt.sign(
    {
      userId: String(payload.userId),
      email: payload.email.toLowerCase().trim(),
      organizationId: payload.organizationId,
      role: payload.role,
    },
    secret,
    {
      algorithm: 'HS256',
      expiresIn: '7d',
      issuer: 'controlmap',
      subject: String(payload.userId),
    }
  );
}

/**
 * Verifies and decodes a signed JWT token.
 * Returns null if token is missing, expired, tampered, or invalid.
 *
 * @param token - The candidate JWT string.
 * @returns AuthTokenPayload | null
 */
export function verifyToken(token: string): AuthTokenPayload | null {
  if (!token || typeof token !== 'string') {
    return null;
  }

  try {
    const secret = getJwtSecret();
    const decoded = jwt.verify(token, secret, {
      algorithms: ['HS256'],
      issuer: 'controlmap',
    });

    if (typeof decoded !== 'object' || decoded === null) {
      return null;
    }

    const raw = decoded as Record<string, unknown>;

    // Validate that all required payload fields exist
    if (
      !raw.userId ||
      !raw.email ||
      raw.organizationId === undefined ||
      raw.organizationId === null ||
      !raw.role
    ) {
      return null;
    }

    return {
      userId: String(raw.userId),
      email: String(raw.email),
      organizationId: raw.organizationId as string | number,
      role: String(raw.role),
    };
  } catch {
    return null;
  }
}

/**
 * Verifies a token and returns a detailed diagnostics result containing
 * error reasons and actionable error messages for HTTP 401 handling.
 *
 * @param token - The candidate JWT string.
 * @returns TokenVerificationResult ({ valid: boolean; payload?: AuthTokenPayload; error?: string; reason?: TokenErrorReason })
 */
export function verifyTokenDetailed(token: string | null | undefined): TokenVerificationResult {
  if (!token || typeof token !== 'string' || token.trim() === '') {
    return {
      valid: false,
      reason: 'MISSING',
      error: 'Authentication token is missing.',
    };
  }

  try {
    const secret = getJwtSecret();
    const decoded = jwt.verify(token, secret, {
      algorithms: ['HS256'],
      issuer: 'controlmap',
    });

    if (typeof decoded !== 'object' || decoded === null) {
      return {
        valid: false,
        reason: 'MALFORMED',
        error: 'Decoded token payload is not an object.',
      };
    }

    const raw = decoded as Record<string, unknown>;
    if (
      !raw.userId ||
      !raw.email ||
      raw.organizationId === undefined ||
      raw.organizationId === null ||
      !raw.role
    ) {
      return {
        valid: false,
        reason: 'INVALID_PAYLOAD',
        error: 'Token payload missing mandatory claims (userId, email, organizationId, role).',
      };
    }

    return {
      valid: true,
      payload: {
        userId: String(raw.userId),
        email: String(raw.email),
        organizationId: raw.organizationId as string | number,
        role: String(raw.role),
      },
    };
  } catch (error: any) {
    if (error instanceof jwt.TokenExpiredError) {
      return {
        valid: false,
        reason: 'EXPIRED',
        error: error.expiredAt
          ? `Authentication token expired at ${error.expiredAt.toISOString()}.`
          : 'Authentication token has expired.',
      };
    }
    if (error instanceof jwt.JsonWebTokenError) {
      if (error.message && error.message.includes('signature')) {
        return {
          valid: false,
          reason: 'INVALID_SIGNATURE',
          error: 'Token signature verification failed.',
        };
      }
      return {
        valid: false,
        reason: 'MALFORMED',
        error: `Token format is malformed: ${error.message}.`,
      };
    }
    return {
      valid: false,
      reason: 'MALFORMED',
      error: 'Unknown token verification failure.',
    };
  }
}

/**
 * Extracts the authentication token from an incoming request.
 * Supports dual transport:
 * 1. Authorization: Bearer <token> HTTP header (highest precedence)
 * 2. auth_token HTTP-only cookie (NextRequest or standard Cookie header)
 *
 * @param request - Standard Web Request or Next.js NextRequest
 * @returns string | null
 */
export function extractTokenFromRequest(request: Request | NextRequest): string | null {
  if (!request) return null;

  // 1. Check Authorization: Bearer <token> header (case-insensitive)
  const authHeader =
    request.headers.get('authorization') || request.headers.get('Authorization');

  if (authHeader) {
    const trimmed = authHeader.trim();
    const match = trimmed.match(/^bearer\s+(.+)$/i);
    if (match && match[1]) {
      return match[1].trim();
    }
  }

  // 2. Check NextRequest.cookies (if incoming request is NextRequest)
  if ('cookies' in request && typeof (request as NextRequest).cookies?.get === 'function') {
    const cookie = (request as NextRequest).cookies.get(AUTH_COOKIE_NAME);
    if (cookie?.value) {
      return cookie.value.trim();
    }
  }

  // 3. Fallback: Parse Cookie header directly from standard Web Request
  const rawCookieHeader = request.headers.get('cookie') || request.headers.get('Cookie');
  if (rawCookieHeader) {
    const cookies = rawCookieHeader.split(';');
    for (const cookieItem of cookies) {
      const [name, ...valParts] = cookieItem.trim().split('=');
      if (name === AUTH_COOKIE_NAME) {
        return decodeURIComponent(valParts.join('=')).trim();
      }
    }
  }

  return null;
}

/**
 * Attaches the signed JWT token to the NextResponse as a secure, HTTP-only cookie.
 *
 * @param response - The outgoing NextResponse
 * @param token - The signed JWT token string
 */
export function setAuthCookie(response: NextResponse, token: string): void {
  response.cookies.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: AUTH_COOKIE_MAX_AGE,
  });
}

/**
 * Clears the auth_token cookie from the response (for logout or invalidated sessions).
 *
 * @param response - The outgoing NextResponse
 */
export function clearAuthCookie(response: NextResponse): void {
  response.cookies.set(AUTH_COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
    expires: new Date(0),
  });
}
