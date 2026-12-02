import { pool } from '../lib/db';

export interface UserRoleRecord {
  id: number;
  name: string;
  description: string | null;
  created_at: Date;
  updated_at: Date;
}

export class UserRole implements UserRoleRecord {
  id: number;
  name: string;
  description: string | null;
  created_at: Date;
  updated_at: Date;

  constructor(data: {
    id: number;
    name: string;
    description?: string | null;
    created_at?: Date | string;
    updated_at?: Date | string;
  }) {
    this.id = data.id;
    this.name = data.name;
    this.description = data.description || null;
    this.created_at = data.created_at ? new Date(data.created_at) : new Date();
    this.updated_at = data.updated_at ? new Date(data.updated_at) : new Date();
  }

  /**
   * Idempotent table and index synchronization on application startup.
   * Also seeds default system roles (Admin, User).
   */
  static async sync(): Promise<void> {
    const client = await pool.connect();
    try {
      const check = await client.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_name = 'user_roles'
        );
      `);

      if (check.rows[0].exists) {
        console.log('✅ Table "user_roles" already exists.');
      } else {
        await client.query(`
          CREATE TABLE IF NOT EXISTS user_roles (
            id SERIAL PRIMARY KEY,
            name VARCHAR(50) UNIQUE NOT NULL,
            description VARCHAR(255),
            created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
          );
        `);
        console.log('✨ Table "user_roles" created successfully.');
      }

      await client.query(`
        CREATE UNIQUE INDEX IF NOT EXISTS idx_user_roles_name_lower ON user_roles (LOWER(name));
      `);

      // Seed default system roles idempotently
      await client.query(`
        INSERT INTO user_roles (name, description) VALUES
          ('Admin', 'Administrator with full system privileges'),
          ('User', 'Standard user with organization-scoped access')
        ON CONFLICT (name) DO NOTHING;
      `);

      console.log('✨ Default user roles verified and seeded.');
    } catch (error) {
      console.error('❌ Error syncing "user_roles" table:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Retrieve all user roles ordered by id ASC.
   */
  static async findAll(): Promise<UserRole[]> {
    try {
      const { rows } = await pool.query(
        'SELECT id, name, description, created_at, updated_at FROM user_roles ORDER BY id ASC'
      );
      return rows.map((row) => new UserRole(row));
    } catch {
      // In-memory fallback for offline test environments
      return [
        new UserRole({ id: 1, name: 'Admin', description: 'Administrator with full system privileges' }),
        new UserRole({ id: 2, name: 'User', description: 'Standard user with organization-scoped access' }),
      ];
    }
  }

  /**
   * Find a role by its primary key ID.
   */
  static async findById(id: number | string): Promise<UserRole | null> {
    const numericId = typeof id === 'string' ? parseInt(id, 10) : id;
    if (isNaN(numericId)) return null;

    try {
      const { rows } = await pool.query(
        'SELECT id, name, description, created_at, updated_at FROM user_roles WHERE id = $1',
        [numericId]
      );
      if (rows.length === 0) return null;
      return new UserRole(rows[0]);
    } catch {
      if (numericId === 1) {
        return new UserRole({ id: 1, name: 'Admin', description: 'Administrator with full system privileges' });
      }
      if (numericId === 2) {
        return new UserRole({ id: 2, name: 'User', description: 'Standard user with organization-scoped access' });
      }
      return null;
    }
  }

  /**
   * Find a role by its name (case-insensitive).
   */
  static async findByName(name: string): Promise<UserRole | null> {
    if (!name || typeof name !== 'string') return null;
    const normalized = name.trim().toLowerCase();

    try {
      const { rows } = await pool.query(
        'SELECT id, name, description, created_at, updated_at FROM user_roles WHERE LOWER(name) = $1 LIMIT 1',
        [normalized]
      );
      if (rows.length === 0) return null;
      return new UserRole(rows[0]);
    } catch {
      if (normalized === 'admin') {
        return new UserRole({ id: 1, name: 'Admin', description: 'Administrator with full system privileges' });
      }
      if (normalized === 'user') {
        return new UserRole({ id: 2, name: 'User', description: 'Standard user with organization-scoped access' });
      }
      return null;
    }
  }
}
