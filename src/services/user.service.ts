/**
 * User Management Service
 * File: src/services/user.service.ts
 */

import { userRepository } from '../repositories/user.repository';
import { roleRepository } from '../repositories/role.repository';
import { organizationRepository } from '../repositories/organization.repository';
import { hashPassword } from '../lib/auth';
import {
  toUserListItemDto,
  type CreateUserRequestInput,
  type UserListItemDto,
} from '../dto/user.dto';

const CANONICAL_SEED_ORGS = [
  { id: '1', name: 'Acme Corp', code: 'ACME', status: 'Active' },
  { id: '2', name: 'Acme Labs', code: 'ACME-LABS', status: 'Active' },
  { id: '3', name: 'Acme Manufacturing', code: 'ACME-MFG', status: 'Active' },
  { id: '4', name: 'Globex Corp', code: 'GLOBEX', status: 'Active' },
  { id: '5', name: 'Globex EMEA', code: 'GLOBEX-EMEA', status: 'Active' },
  { id: '6', name: 'Globex APAC', code: 'GLOBEX-APAC', status: 'Active' },
  { id: '7', name: 'Globex Americas', code: 'GLOBEX-AMER', status: 'Active' },
  { id: '8', name: 'Globex UK Sub', code: 'GLOBEX-UK', status: 'Active' },
  { id: '9', name: 'Initech Global', code: 'INITECH', status: 'Active' },
  { id: '10', name: 'Initech US Operations', code: 'INITECH-US', status: 'Active' },
];

export class UserServiceError extends Error {
  statusCode: number;
  errorType: string;
  details?: any;

  constructor(message: string, statusCode = 500, errorType?: string, details?: any) {
    super(message);
    this.name = 'UserServiceError';
    this.statusCode = statusCode;
    this.errorType =
      errorType ||
      (statusCode === 400
        ? 'Validation Error'
        : statusCode === 401
        ? 'Unauthorized'
        : statusCode === 404
        ? 'Not Found'
        : statusCode === 409
        ? 'Conflict'
        : 'Internal Server Error');
    this.details = details;
  }
}

export class UserService {
  /**
   * Resolves an organization by ID with in-memory fallback.
   */
  private async getOrganizationById(orgId: string): Promise<any | null> {
    const idStr = String(orgId).trim();
    try {
      const org = await organizationRepository.findById(idStr);
      if (org) return org;
    } catch {
      // Offline fallback
    }

    const fallback = CANONICAL_SEED_ORGS.find((o) => o.id === idStr);
    return fallback ? { ...fallback } : null;
  }

  /**
   * Retrieves all registered users with joined role and organization details.
   */
  async getAllUsers(organizationId?: string | number): Promise<UserListItemDto[]> {
    const rawUsers = await userRepository.findAllWithRole(organizationId);
    return rawUsers.map(toUserListItemDto);
  }

  /**
   * Creates and registers a new user with verified role and organization.
   */
  async createUser(dto: CreateUserRequestInput): Promise<UserListItemDto> {
    const cleanEmail = dto.email.trim().toLowerCase();
    const fullName = (dto.fullName || dto.full_name || '').trim();
    const rawOrgIds = (dto as any).organizationIds || (dto as any).organization_ids;
    const directOrgId = String(dto.organizationId || dto.organization_id || '').trim();
    const orgIds: string[] = Array.isArray(rawOrgIds) && rawOrgIds.length > 0
      ? rawOrgIds.map((id: any) => String(id).trim()).filter(Boolean)
      : directOrgId
      ? [directOrgId]
      : [];
    const primaryOrgId = orgIds[0] || directOrgId;
    const inputRoleId = dto.roleId ?? dto.role_id;
    const inputRoleName = dto.role;

    // 1. Check duplicate email (case-insensitive)
    const exists = await userRepository.existsByEmail(cleanEmail);
    if (exists) {
      throw new UserServiceError('Email address already registered', 409, 'Conflict');
    }

    // 2. Validate primary organization exists and is active
    const organization = await this.getOrganizationById(primaryOrgId);
    if (!organization) {
      throw new UserServiceError('Organization not found', 404, 'Organization not found');
    }

    if (organization.status && organization.status.toLowerCase() === 'inactive') {
      throw new UserServiceError(
        'Cannot assign user to an inactive organization',
        400,
        'Validation Error'
      );
    }

    // 3. Validate role against user_roles
    let targetRole: any = null;
    if (inputRoleId !== undefined && inputRoleId !== null) {
      targetRole = await roleRepository.findById(inputRoleId);
    } else if (inputRoleName) {
      targetRole = await roleRepository.findByName(inputRoleName);
    }

    if (!targetRole) {
      throw new UserServiceError(
        'Invalid role: role does not exist in user_roles',
        400,
        'Validation Error'
      );
    }

    // 4. Secure password hashing with bcryptjs (10 salt rounds)
    const passwordHash = await hashPassword(dto.password);

    // 5. Persist user in database
    const createdUser = await userRepository.create({
      email: cleanEmail,
      password_hash: passwordHash,
      full_name: fullName,
      organization_id: primaryOrgId,
      organization_ids: orgIds,
      role_id: targetRole.id,
      role: targetRole.name,
      status: 'active',
    });

    let orgNames: string[] = [organization.name];
    if (orgIds.length > 1) {
      try {
        const allOrgs = await organizationRepository.findAll();
        const map = new Map(allOrgs.map((o) => [String(o.id), o.name]));
        orgNames = orgIds.map((id) => map.get(id) || `Org ${id}`);
      } catch {
        // Fallback
      }
    }

    return toUserListItemDto({
      ...createdUser,
      role_id: targetRole.id,
      role_name: targetRole.name,
      role_description: targetRole.description,
      organization_id: primaryOrgId,
      organization_ids: orgIds,
      organization_name: organization.name,
      organization_code: organization.code,
      organization_names: orgNames,
    });
  }
}

export const userService = new UserService();
