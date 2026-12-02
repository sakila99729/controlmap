/**
 * User Management DTOs and Validation Schemas
 * File: src/dto/user.dto.ts
 */

import { z } from 'zod';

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
      if (!trimmed || !/^\d+$/.test(trimmed) || Number(trimmed) <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Organization ID must be a positive integer',
        });
      }
    }
  })
  .transform((val) => String(val).trim());

const organizationIdsSchema = z
  .union([
    z.array(z.union([z.string(), z.number()])),
    z.string(),
    z.number(),
  ])
  .transform((val) => {
    if (Array.isArray(val)) {
      return val.map((v) => String(v).trim()).filter(Boolean);
    }
    const str = String(val).trim();
    return str ? [str] : [];
  });

const roleIdSchema = z
  .union([
    z.number().int().positive('Role ID must be a positive integer'),
    z.string().min(1, 'Role ID is required'),
  ])
  .superRefine((val, ctx) => {
    if (typeof val === 'number') {
      if (!Number.isInteger(val) || val <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Role ID must be a positive integer',
        });
      }
    } else if (typeof val === 'string') {
      const trimmed = val.trim();
      if (!trimmed || !/^\d+$/.test(trimmed) || Number(trimmed) <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Role ID must be a positive integer',
        });
      }
    }
  })
  .transform((val) => Number(val));

export const CreateUserSchema = z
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
      if (copy.roleId !== undefined && copy.role_id === undefined) {
        copy.role_id = copy.roleId;
      } else if (copy.role_id !== undefined && copy.roleId === undefined) {
        copy.roleId = copy.role_id;
      }

      // Handle multiple organizationIds
      const orgIds = copy.organizationIds || copy.organization_ids;
      if (Array.isArray(orgIds) && orgIds.length > 0) {
        copy.organizationIds = orgIds.map(String);
        copy.organization_ids = copy.organizationIds;
        if (!copy.organizationId && !copy.organization_id) {
          copy.organizationId = String(orgIds[0]);
          copy.organization_id = String(orgIds[0]);
        }
      } else if (copy.organizationId || copy.organization_id) {
        const singleOrg = String(copy.organizationId || copy.organization_id);
        if (!copy.organizationIds && !copy.organization_ids) {
          copy.organizationIds = [singleOrg];
          copy.organization_ids = [singleOrg];
        }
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
    organizationIds: organizationIdsSchema.optional(),
    organization_ids: organizationIdsSchema.optional(),
    roleId: roleIdSchema.optional(),
    role_id: roleIdSchema.optional(),
    role: z.string().optional(),
  }))
  .superRefine((data: any, ctx) => {
    if (!data.fullName && !data.full_name) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['fullName'],
        message: 'Full name is required',
      });
    }
    if (!data.organizationId && !data.organization_id && (!data.organizationIds || data.organizationIds.length === 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['organizationId'],
        message: 'Organization ID is required',
      });
    }
    if (data.roleId === undefined && data.role_id === undefined && !data.role) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['roleId'],
        message: 'Role ID is required',
      });
    }
  });

export const CreateUserRequestDto = CreateUserSchema;
export type CreateUserRequestDto = z.infer<typeof CreateUserSchema>;
export type CreateUserRequestInput = CreateUserRequestDto;
export type CreateUserInput = CreateUserRequestDto;

export interface UserListItemDto {
  id: string;
  email: string;
  full_name: string;
  fullName: string;
  organization_id: string;
  organizationId: string;
  organization_ids?: string[];
  organizationIds?: string[];
  organization_names?: string[];
  organizationNames?: string[];
  organization_name?: string;
  organizationName?: string;
  organization?: {
    id: string;
    name: string;
    code: string;
  };
  role_id: number;
  roleId: number;
  role: string;
  role_name?: string;
  roleName?: string;
  role_details?: {
    id: number;
    name: string;
    description?: string | null;
  };
  status: string;
  created_at: string;
  createdAt: string;
  updated_at: string;
  updatedAt: string;
}

export function toUserListItemDto(row: any): UserListItemDto {
  const name = String(row.full_name || row.fullName || '').trim();
  const orgId = String(row.organization_id || row.organizationId || '').trim();
  const rawOrgIds = Array.isArray(row.organization_ids)
    ? row.organization_ids.map(String)
    : Array.isArray(row.organizationIds)
    ? row.organizationIds.map(String)
    : orgId
    ? [orgId]
    : [];
  const rawOrgNames = Array.isArray(row.organization_names)
    ? row.organization_names.map(String)
    : Array.isArray(row.organizationNames)
    ? row.organizationNames.map(String)
    : row.organization_name
    ? [String(row.organization_name)]
    : [];

  const roleId = Number(row.role_id || row.roleId || 2);
  const roleName = String(
    row.role_name || row.roleName || row.role || (roleId === 1 ? 'Admin' : 'User')
  );
  const orgName = row.organization_name || row.organizationName || '';
  const orgCode = row.organization_code || row.organizationCode || '';

  const createdAt = row.created_at
    ? typeof row.created_at === 'string'
      ? row.created_at
      : new Date(row.created_at).toISOString()
    : new Date().toISOString();

  const updatedAt = row.updated_at
    ? typeof row.updated_at === 'string'
      ? row.updated_at
      : new Date(row.updated_at).toISOString()
    : new Date().toISOString();

  return {
    id: String(row.id),
    email: String(row.email).trim().toLowerCase(),
    full_name: name,
    fullName: name,
    organization_id: orgId,
    organizationId: orgId,
    organization_ids: rawOrgIds,
    organizationIds: rawOrgIds,
    organization_names: rawOrgNames,
    organizationNames: rawOrgNames,
    organization_name: orgName,
    organizationName: orgName,
    organization: orgName ? { id: orgId, name: orgName, code: orgCode } : undefined,
    role_id: roleId,
    roleId: roleId,
    role: roleName,
    role_name: roleName,
    roleName: roleName,
    role_details: {
      id: roleId,
      name: roleName,
      description: row.role_description || null,
    },
    status: String(row.status || 'active'),
    created_at: createdAt,
    createdAt: createdAt,
    updated_at: updatedAt,
    updatedAt: updatedAt,
  };
}
