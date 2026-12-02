/**
 * Core Authentication and User Types for ControlMap
 */

export type UserRole = 'admin' | 'member' | 'viewer' | string;
export type UserStatus = 'active' | 'inactive' | 'suspended' | string;

/**
 * Database record structure for the `users` table.
 */
export interface UserRecord {
  id: string;
  email: string;
  password_hash: string;
  full_name: string;
  organization_id: string;
  role: UserRole;
  status: UserStatus;
  created_at: Date;
  updated_at: Date;
}

/**
 * Input data for creating a new user record.
 */
export interface CreateUserData {
  email: string;
  password_hash: string;
  full_name: string;
  organization_id: string | number;
  role?: UserRole;
  status?: UserStatus;
}

/**
 * Input data for updating an existing user record.
 */
export interface UpdateUserData {
  email?: string;
  password_hash?: string;
  full_name?: string;
  organization_id?: string | number;
  role?: UserRole;
  status?: UserStatus;
}

/**
 * Safe user DTO serialized for client-facing responses.
 * `password_hash` is strictly excluded.
 */
export interface SafeUser {
  id: string;
  email: string;
  full_name: string;
  organization_id: string;
  role: UserRole;
  status: UserStatus;
  created_at: Date;
  updated_at: Date;
}

/**
 * Core JWT payload claims embedded in signed tokens.
 */
export interface AuthTokenPayload {
  userId: string;
  email: string;
  organizationId: string | number;
  role: string;
}

/**
 * Decoded JWT claims including RFC 7519 registered attributes.
 */
export interface DecodedAuthToken extends AuthTokenPayload {
  iat: number;
  exp: number;
  sub?: string;
  iss?: string;
}

/**
 * Verification outcome reason when a token fails inspection.
 */
export type TokenErrorReason =
  | 'MISSING'
  | 'EXPIRED'
  | 'MALFORMED'
  | 'INVALID_SIGNATURE'
  | 'INVALID_PAYLOAD';

/**
 * Detailed token verification result object.
 */
export type TokenVerificationResult =
  | { valid: true; payload: AuthTokenPayload; error?: undefined }
  | { valid: false; reason: TokenErrorReason; error: string; payload?: undefined };

/**
 * Common API Response envelope interface.
 */
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

/**
 * Login & Register response data payload.
 */
export interface AuthResponseData {
  user: SafeUser;
  token: string;
  organization?: {
    id: string;
    name: string;
    code: string;
    level_id: number;
  };
}

/**
 * User me endpoint response data payload.
 */
export interface UserMeData {
  user: SafeUser;
  organization: {
    id: string;
    name: string;
    code: string;
    level_id: number;
    parent_id?: string | null;
    lineage_path?: string | null;
  };
  ancestors?: Array<{ id: string; name: string; code: string }>;
  descendants?: Array<{ id: string; name: string; code: string }>;
  accessibleOrganizationIds?: string[];
}
