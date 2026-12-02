import { pool } from '../lib/db';
import type {
  UserRecord as BaseUserRecord,
  CreateUserData as BaseCreateUserData,
  UpdateUserData as BaseUpdateUserData,
  SafeUser as BaseSafeUser,
  UserRole as StringUserRole,
  UserStatus,
} from '../types/auth';

export type { UserStatus };

export interface UserRecord extends BaseUserRecord {
  role_id: number;
  role_name?: string;
  organization_ids?: string[];
}

export interface CreateUserData extends BaseCreateUserData {
  role_id?: number;
  role_name?: string;
  organization_ids?: (string | number)[];
}

export interface UpdateUserData extends BaseUpdateUserData {
  role_id?: number;
  role_name?: string;
  organization_ids?: (string | number)[];
}

export interface SafeUser extends BaseSafeUser {
  role_id: number;
  role_name?: string;
  organization_ids?: string[];
}

export class User implements UserRecord {
  id: string;
  email: string;
  password_hash: string;
  full_name: string;
  organization_id: string;
  role_id: number;
  role: StringUserRole;
  role_name?: string;
  status: UserStatus;
  created_at: Date;
  updated_at: Date;

  constructor(data: {
    id?: string;
    email: string;
    password_hash: string;
    full_name: string;
    organization_id: string | number;
    role_id?: number;
    role?: StringUserRole;
    role_name?: string;
    status?: UserStatus;
    created_at?: Date | string;
    updated_at?: Date | string;
  }) {
    this.id = data.id || '';
    this.email = data.email;
    this.password_hash = data.password_hash;
    this.full_name = data.full_name;
    this.organization_id = String(data.organization_id);

    // Default role_id to 1 if role is admin-like, otherwise 2 (User)
    if (typeof data.role_id === 'number') {
      this.role_id = data.role_id;
    } else if (
      data.role &&
      ['admin', 'superadmin', 'global_superadmin', 'org_admin'].includes(
        String(data.role).toLowerCase()
      )
    ) {
      this.role_id = 1;
    } else {
      this.role_id = 2;
    }

    this.role_name = data.role_name || (this.role_id === 1 ? 'Admin' : 'User');
    this.role = data.role || this.role_name || (this.role_id === 1 ? 'Admin' : 'User');
    this.status = data.status || 'active';
    this.created_at = data.created_at ? new Date(data.created_at) : new Date();
    this.updated_at = data.updated_at ? new Date(data.updated_at) : new Date();
  }

  /**
   * Serializes the user record into a safe object omitting the password hash.
   */
  toSafeUser(): SafeUser {
    return {
      id: this.id,
      email: this.email,
      full_name: this.full_name,
      organization_id: this.organization_id,
      role_id: this.role_id,
      role: this.role,
      role_name: this.role_name,
      status: this.status,
      created_at: this.created_at,
      updated_at: this.updated_at,
    };
  }

  /**
   * Idempotent table, index, and migration synchronization on application boot.
   */
  static async sync(): Promise<void> {
    const client = await pool.connect();
    try {
      // Ensure pgcrypto is available for gen_random_uuid()
      await client.query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto";`);

      const check = await client.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_name = 'users'
        );
      `);

      if (check.rows[0].exists) {
        console.log('✅ Table "users" already exists.');
      } else {
        await client.query(`
          CREATE TABLE users (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            email VARCHAR(255) NOT NULL,
            password_hash VARCHAR(255) NOT NULL,
            full_name VARCHAR(150) NOT NULL,
            organization_id BIGINT NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
            role_id INT NOT NULL REFERENCES user_roles(id) ON DELETE RESTRICT,
            role VARCHAR(50),
            status VARCHAR(20) NOT NULL DEFAULT 'active',
            created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
          );
        `);
        console.log('✨ Table "users" created successfully.');
      }

      // Safe migration for existing databases:
      // 1. Add role_id column if not exists (initially nullable)
      await client.query(`
        ALTER TABLE users ADD COLUMN IF NOT EXISTS role_id INT;
      `);

      // 2. Backfill role_id for existing admin users
      await client.query(`
        UPDATE users 
        SET role_id = (SELECT id FROM user_roles WHERE LOWER(name) = 'admin' LIMIT 1)
        WHERE role_id IS NULL AND LOWER(COALESCE(role, '')) IN ('admin', 'superadmin', 'global_superadmin', 'org_admin');
      `);

      // 3. Backfill role_id for all remaining users to 'User'
      await client.query(`
        UPDATE users 
        SET role_id = (SELECT id FROM user_roles WHERE LOWER(name) = 'user' LIMIT 1)
        WHERE role_id IS NULL;
      `);

      // 4. Ensure fallback default role_id if any row remains null
      await client.query(`
        UPDATE users
        SET role_id = 2
        WHERE role_id IS NULL;
      `);

      // 5. Add foreign key constraint fk_users_role_id if not present
      await client.query(`
        DO $$
        BEGIN
          IF NOT EXISTS (
            SELECT 1 FROM information_schema.table_constraints 
            WHERE constraint_name = 'fk_users_role_id' AND table_name = 'users'
          ) AND NOT EXISTS (
            SELECT 1 FROM information_schema.key_column_usage
            WHERE table_name = 'users' AND column_name = 'role_id'
              AND constraint_name IN (
                SELECT constraint_name FROM information_schema.table_constraints 
                WHERE constraint_type = 'FOREIGN KEY' AND table_name = 'users'
              )
          ) THEN
            ALTER TABLE users 
            ADD CONSTRAINT fk_users_role_id 
            FOREIGN KEY (role_id) REFERENCES user_roles(id) ON DELETE RESTRICT;
          END IF;
        END $$;
      `);

      // 6. Set role_id to NOT NULL
      await client.query(`
        ALTER TABLE users ALTER COLUMN role_id SET NOT NULL;
      `);

      // 7. Make legacy role column nullable
      await client.query(`
        ALTER TABLE users ALTER COLUMN role DROP NOT NULL;
      `);

      // 8. Synchronize legacy role column with user_roles.name
      await client.query(`
        UPDATE users u
        SET role = r.name
        FROM user_roles r
        WHERE u.role_id = r.id AND (u.role IS NULL OR u.role <> r.name);
      `);

      // Verify indexes
      await client.query(`
        CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_lower ON users (LOWER(email));
      `);
      await client.query(`
        CREATE INDEX IF NOT EXISTS idx_users_organization_id ON users (organization_id);
      `);
      await client.query(`
        CREATE INDEX IF NOT EXISTS idx_users_role_id ON users (role_id);
      `);
      console.log('✨ Indexes and foreign key on "users" verified.');
    } catch (error) {
      console.error('❌ Error syncing "users" table:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Find a user by their UUID primary key, joining user_roles.
   */
  static async findById(id: string): Promise<User | null> {
    const { rows } = await pool.query(
      `SELECT u.*, r.name as role_name, COALESCE(r.name, u.role) as role
       FROM users u
       LEFT JOIN user_roles r ON u.role_id = r.id
       WHERE u.id = $1`,
      [id]
    );
    if (rows.length === 0) return null;
    return new User(rows[0]);
  }

  /**
   * Find a user by case-insensitive email address, joining user_roles.
   */
  static async findByEmail(email: string): Promise<User | null> {
    if (!email || typeof email !== 'string') return null;
    const normalizedEmail = email.trim().toLowerCase();
    const { rows } = await pool.query(
      `SELECT u.*, r.name as role_name, COALESCE(r.name, u.role) as role
       FROM users u
       LEFT JOIN user_roles r ON u.role_id = r.id
       WHERE LOWER(u.email) = LOWER($1)`,
      [normalizedEmail]
    );
    if (rows.length === 0) return null;
    return new User(rows[0]);
  }

  /**
   * Create a new user record with role_id linkage.
   */
  static async create(data: CreateUserData): Promise<User> {
    const normalizedEmail = data.email.trim().toLowerCase();
    const status = data.status || 'active';

    let roleId = data.role_id;
    if (roleId === undefined) {
      if (
        data.role &&
        ['admin', 'superadmin', 'global_superadmin', 'org_admin'].includes(
          String(data.role).toLowerCase()
        )
      ) {
        roleId = 1;
      } else {
        roleId = 2;
      }
    }

    const { rows } = await pool.query(
      `INSERT INTO users (email, password_hash, full_name, organization_id, role_id, role, status)
       VALUES ($1, $2, $3, $4, $5, COALESCE((SELECT name FROM user_roles WHERE id = $5 LIMIT 1), $6), $7)
       RETURNING *`,
      [
        normalizedEmail,
        data.password_hash,
        data.full_name.trim(),
        data.organization_id,
        roleId,
        data.role || (roleId === 1 ? 'Admin' : 'User'),
        status,
      ]
    );
    const created = await User.findById(rows[0].id);
    return created || new User({ ...rows[0], role_id: roleId });
  }

  /**
   * Update an existing user record.
   */
  static async update(id: string, data: UpdateUserData): Promise<User | null> {
    const fields: string[] = [];
    const values: any[] = [];
    let queryIndex = 1;

    if (data.email !== undefined) {
      fields.push(`email = $${queryIndex++}`);
      values.push(data.email.trim().toLowerCase());
    }
    if (data.password_hash !== undefined) {
      fields.push(`password_hash = $${queryIndex++}`);
      values.push(data.password_hash);
    }
    if (data.full_name !== undefined) {
      fields.push(`full_name = $${queryIndex++}`);
      values.push(data.full_name.trim());
    }
    if (data.organization_id !== undefined) {
      fields.push(`organization_id = $${queryIndex++}`);
      values.push(data.organization_id);
    }
    if (data.role_id !== undefined) {
      fields.push(`role_id = $${queryIndex++}`);
      values.push(data.role_id);
      fields.push(
        `role = COALESCE((SELECT name FROM user_roles WHERE id = $${queryIndex - 1} LIMIT 1), role)`
      );
    } else if (data.role !== undefined) {
      fields.push(`role = $${queryIndex++}`);
      values.push(data.role);
    }
    if (data.status !== undefined) {
      fields.push(`status = $${queryIndex++}`);
      values.push(data.status);
    }

    if (fields.length === 0) {
      return User.findById(id);
    }

    fields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id);

    const query = `
      UPDATE users
      SET ${fields.join(', ')}
      WHERE id = $${queryIndex}
      RETURNING *
    `;

    const { rows } = await pool.query(query, values);
    if (rows.length === 0) return null;
    return User.findById(id);
  }

  /**
   * Delete a user by ID.
   */
  static async delete(id: string): Promise<boolean> {
    const { rowCount } = await pool.query('DELETE FROM users WHERE id = $1', [id]);
    return (rowCount ?? 0) > 0;
  }

  /**
   * Find all users belonging to a specific organization, joining user_roles.
   */
  static async findByOrganizationId(organizationId: string | number): Promise<User[]> {
    const { rows } = await pool.query(
      `SELECT u.*, r.name as role_name, COALESCE(r.name, u.role) as role
       FROM users u
       LEFT JOIN user_roles r ON u.role_id = r.id
       WHERE u.organization_id = $1
       ORDER BY u.created_at ASC`,
      [organizationId]
    );
    return rows.map((row) => new User(row));
  }
}
