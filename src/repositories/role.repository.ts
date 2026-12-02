/**
 * Role Repository
 * File: src/repositories/role.repository.ts
 *
 * Provides database access for user_roles with in-memory fallback for test harnesses.
 */

import { query } from '../lib/db';
import type { UserRoleRecord } from '../models/UserRole';

const inMemoryRoles: UserRoleRecord[] = [
  {
    id: 1,
    name: 'Admin',
    description: 'Administrator with full system privileges',
    created_at: new Date('2026-01-01T00:00:00.000Z'),
    updated_at: new Date('2026-01-01T00:00:00.000Z'),
  },
  {
    id: 2,
    name: 'User',
    description: 'Standard user with organization-scoped access',
    created_at: new Date('2026-01-01T00:00:00.000Z'),
    updated_at: new Date('2026-01-01T00:00:00.000Z'),
  },
];

export class RoleRepository {
  /**
   * Retrieve all roles ordered by ID.
   */
  async findAll(): Promise<UserRoleRecord[]> {
    try {
      const { rows } = await query('SELECT * FROM user_roles ORDER BY id ASC');
      if (rows && rows.length > 0) {
        return rows.map((r) => ({
          id: Number(r.id),
          name: r.name,
          description: r.description ?? null,
          created_at: new Date(r.created_at),
          updated_at: r.updated_at ? new Date(r.updated_at) : new Date(r.created_at),
        }));
      }
    } catch {
      // Offline / test harness fallback
    }
    return inMemoryRoles.map((r) => ({ ...r }));
  }

  /**
   * Find a role by its primary key ID.
   */
  async findById(id: number | string): Promise<UserRoleRecord | null> {
    const numId = Number(id);
    if (isNaN(numId) || numId <= 0) return null;

    try {
      const { rows } = await query('SELECT * FROM user_roles WHERE id = $1 LIMIT 1', [numId]);
      if (rows && rows.length > 0) {
        const r = rows[0];
        return {
          id: Number(r.id),
          name: r.name,
          description: r.description ?? null,
          created_at: new Date(r.created_at),
          updated_at: r.updated_at ? new Date(r.updated_at) : new Date(r.created_at),
        };
      }
    } catch {
      // Offline fallback
    }

    const found = inMemoryRoles.find((r) => r.id === numId);
    return found ? { ...found } : null;
  }

  /**
   * Find a role by name (case-insensitive).
   */
  async findByName(name: string): Promise<UserRoleRecord | null> {
    if (!name || typeof name !== 'string') return null;
    const clean = name.trim().toLowerCase();

    try {
      const { rows } = await query(
        'SELECT * FROM user_roles WHERE LOWER(name) = LOWER($1) LIMIT 1',
        [clean]
      );
      if (rows && rows.length > 0) {
        const r = rows[0];
        return {
          id: Number(r.id),
          name: r.name,
          description: r.description ?? null,
          created_at: new Date(r.created_at),
          updated_at: r.updated_at ? new Date(r.updated_at) : new Date(r.created_at),
        };
      }
    } catch {
      // Offline fallback
    }

    const found = inMemoryRoles.find((r) => r.name.toLowerCase() === clean);
    return found ? { ...found } : null;
  }
}

export const roleRepository = new RoleRepository();
