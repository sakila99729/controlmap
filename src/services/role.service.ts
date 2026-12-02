/**
 * Role Service
 * File: src/services/role.service.ts
 */

import { roleRepository } from '../repositories/role.repository';
import { toUserRoleDto, type UserRoleDto } from '../dto/role.dto';

export class RoleService {
  /**
   * Returns all available system roles as UserRoleDto array.
   */
  async getAllRoles(): Promise<UserRoleDto[]> {
    const roles = await roleRepository.findAll();
    return roles.map(toUserRoleDto);
  }

  /**
   * Retrieves a single system role by ID.
   */
  async getRoleById(id: number | string): Promise<UserRoleDto | null> {
    const role = await roleRepository.findById(id);
    return role ? toUserRoleDto(role) : null;
  }
}

export const roleService = new RoleService();
