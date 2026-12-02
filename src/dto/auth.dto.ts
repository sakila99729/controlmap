import { z } from 'zod';
import type { UserRecord, SafeUser } from '../types/auth';

// ============================================================================
// 1. Organization ID Validator
// ============================================================================
const organizationIdSchema = z
  .union([
    z.string().min(1, 'Organization ID is required'),
    z.number().int().positive('Organization ID must be a positive integer'),
  ])
  .superRefine((val, ctx) => {
    if (typeof val === 'number') {
      if (!Number.isInteger(val) || val <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Organization ID must be a positive integer',
        });
      }
    } else if (typeof val === 'string') {
      const trimmed = val.trim();
      if (!trimmed) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Organization ID is required',
        });
        return;
      }
      if (!/^\d+$/.test(trimmed)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Invalid organization ID format',
        });
        return;
      }
      const num = Number(trimmed);
      if (num <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Organization ID must be a positive integer',
        });
      }
    }
  })
  .transform((val) => String(val).trim());

// ============================================================================
// 2. Registration Schemas & DTO
// ============================================================================
export const RegisterSchema = z
  .preprocess((raw: any) => {
    if (raw && typeof raw === 'object') {
      const copy = { ...raw };
      if (copy.fullName !== undefined && copy.full_name === undefined) {
        copy.full_name = copy.fullName;
      } else if (copy.full_name !== undefined && copy.fullName === undefined) {
        copy.fullName = copy.full_name;
      }
      if (copy.organizationId !== undefined && copy.organization_id === undefined) {
        copy.organization_id = copy.organizationId;
      } else if (copy.organization_id !== undefined && copy.organizationId === undefined) {
        copy.organizationId = copy.organization_id;
      }
      return copy;
    }
    return raw;
  },
  z.object({
    email: z
      .string()
      .trim()
      .toLowerCase()
      .min(1, 'Email is required')
      .email('Invalid email address')
      .max(254, 'Email cannot exceed 254 characters'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters in length')
      .max(500, 'Password must not exceed 500 characters')
      .refine((val) => val.trim().length > 0, {
        message: 'Password cannot consist solely of whitespace',
      }),
    fullName: z
      .string()
      .trim()
      .min(1, 'Full name is required')
      .max(255, 'Full name cannot exceed 255 characters')
      .refine((val) => val.trim().length > 0, {
        message: 'Full name cannot consist solely of whitespace',
      })
      .optional(),
    full_name: z
      .string()
      .trim()
      .min(1, 'Full name is required')
      .max(255, 'Full name cannot exceed 255 characters')
      .refine((val) => val.trim().length > 0, {
        message: 'Full name cannot consist solely of whitespace',
      })
      .optional(),
    organizationId: organizationIdSchema.optional(),
    organization_id: organizationIdSchema.optional(),
    role: z
      .string()
      .optional()
      .transform((val) => (val && val.trim() ? val.trim() : 'user')),
  }))
  .superRefine((data: any, ctx) => {
    if (!data.fullName && !data.full_name) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['fullName'],
        message: 'Full name is required',
      });
    }
    if (!data.organizationId && !data.organization_id) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['organizationId'],
        message: 'Organization ID is required',
      });
    }
  });

export const RegisterRequestDto = RegisterSchema;
export type RegisterRequestDto = z.infer<typeof RegisterSchema>;
export type RegisterRequestInput = RegisterRequestDto;

// ============================================================================
// 3. Login Schemas & DTO
// ============================================================================
export const LoginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, 'Email is required')
    .email('Please provide a valid email address'),
  password: z
    .string()
    .min(1, 'Password is required'),
});

export const LoginRequestDto = LoginSchema;
export type LoginRequestDto = z.infer<typeof LoginSchema>;
export type LoginRequestInput = LoginRequestDto;

// ============================================================================
// 4. Response & Lineage DTO Interfaces
// ============================================================================

export interface SafeUserDto {
  id: string;
  email: string;
  full_name: string;
  fullName: string;
  organization_id: string;
  organizationId: string;
  role_id?: number;
  roleId?: number;
  role_name?: string;
  roleName?: string;
  role: string;
  status: string;
  created_at: string;
  createdAt: string;
  updated_at: string;
  updatedAt: string;
}

export interface OrganizationSummaryDto {
  id: string;
  name: string;
  code: string;
  level_id: number;
  parent_id: string | null;
  lineage_path: string | null;
  status: string;
  url_connection_name?: string | null;
}

export interface UserLineageDto {
  current: OrganizationSummaryDto;
  ancestors: OrganizationSummaryDto[];
  descendants: OrganizationSummaryDto[];
  accessibleOrganizationIds: string[];
  accessible_organization_ids: string[];
}

export interface AuthResponseDataDto {
  user: SafeUserDto;
  token: string;
  organization?: OrganizationSummaryDto;
}

export interface MeResponseDataDto {
  user: SafeUserDto;
  organization: OrganizationSummaryDto;
  ancestors: OrganizationSummaryDto[];
  descendants: OrganizationSummaryDto[];
  accessibleOrganizationIds: string[];
  accessible_organization_ids: string[];
  lineage: UserLineageDto;
}

/**
 * Serializes a raw database record or User entity into a safe user DTO.
 * Guarantees password_hash is strictly excluded.
 */
export function toSafeUser(user: any): SafeUserDto {
  const name = String(user.full_name || user.fullName || '').trim();
  const orgId = String(user.organization_id || user.organizationId || '').trim();
  const createdAt = user.created_at
    ? typeof user.created_at === 'string'
      ? user.created_at
      : new Date(user.created_at).toISOString()
    : new Date().toISOString();
  const updatedAt = user.updated_at
    ? typeof user.updated_at === 'string'
      ? user.updated_at
      : new Date(user.updated_at).toISOString()
    : new Date().toISOString();

  const roleId =
    user.role_id !== undefined && user.role_id !== null
      ? Number(user.role_id)
      : user.roleId !== undefined && user.roleId !== null
      ? Number(user.roleId)
      : undefined;
  const roleName =
    user.role_name ||
    user.roleName ||
    (roleId === 1 ? 'Admin' : roleId === 2 ? 'User' : undefined);

  return {
    id: String(user.id),
    email: String(user.email).trim().toLowerCase(),
    full_name: name,
    fullName: name,
    organization_id: orgId,
    organizationId: orgId,
    role_id: roleId,
    roleId: roleId,
    role_name: roleName,
    roleName: roleName,
    role: String(user.role || roleName || 'user'),
    status: String(user.status || 'active'),
    created_at: createdAt,
    createdAt: createdAt,
    updated_at: updatedAt,
    updatedAt: updatedAt,
  };
}
