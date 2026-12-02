import pg from 'pg';
import dotenv from 'dotenv';
import path from 'path';

const { Pool } = pg;

// Load environment variables from .env.local first, fallback to .env
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

if (!process.env.DATABASE_URL) {
  console.error('Error: DATABASE_URL is not set in your .env or .env.local file.');
  process.exit(1);
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function initDB() {
  const client = await pool.connect();
  try {
    console.log('Connected to the database. Starting initialization...');

    console.log("Creating 'organization_levels' table if it doesn't exist...");
    await client.query(`
      CREATE TABLE IF NOT EXISTS organization_levels (
        id SERIAL PRIMARY KEY,
        level_name VARCHAR(50) NOT NULL,
        rank_order INT NOT NULL,
        description VARCHAR(255)
      );
    `);

    console.log("Creating 'organizations' table if it doesn't exist...");
    await client.query(`
      CREATE TABLE IF NOT EXISTS organizations (
        id BIGSERIAL PRIMARY KEY,
        name VARCHAR(150) NOT NULL,
        code VARCHAR(50) UNIQUE NOT NULL,
        level_id INT REFERENCES organization_levels(id) ON DELETE RESTRICT,
        parent_id BIGINT REFERENCES organizations(id) ON DELETE SET NULL,
        lineage_path VARCHAR(500),
        url_connection_name VARCHAR(255),
        status VARCHAR(20) NOT NULL
      );
    `);

    console.log('Ensuring "url_connection_name" column exists in "organizations"...');
    await client.query(`
      ALTER TABLE organizations 
      ADD COLUMN IF NOT EXISTS url_connection_name VARCHAR(255);
    `);

    console.log("Ensuring 'pgcrypto' extension exists for UUID generation...");
    await client.query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto";`);

    console.log("Creating 'user_roles' table if it doesn't exist...");
    await client.query(`
      CREATE TABLE IF NOT EXISTS user_roles (
        id SERIAL PRIMARY KEY,
        name VARCHAR(50) UNIQUE NOT NULL,
        description VARCHAR(255),
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    console.log("Creating unique case-insensitive index on 'user_roles.name'...");
    await client.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_user_roles_name_lower ON user_roles (LOWER(name));
    `);

    console.log("Seeding default roles in 'user_roles' if they don't exist...");
    await client.query(`
      INSERT INTO user_roles (name, description) VALUES
        ('Admin', 'Administrator with full system privileges'),
        ('User', 'Standard user with organization-scoped access')
      ON CONFLICT (name) DO NOTHING;
    `);

    console.log("Creating 'users' table if it doesn't exist...");
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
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

    console.log("Running safe migration on 'users' table if needed...");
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

    // 6. Enforce NOT NULL on role_id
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

    console.log("Creating unique case-insensitive index on 'users.email'...");
    await client.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_lower ON users (LOWER(email));
    `);

    console.log("Creating index on 'users.organization_id'...");
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_users_organization_id ON users (organization_id);
    `);

    console.log("Creating index on 'users.role_id'...");
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_users_role_id ON users (role_id);
    `);

    console.log("Adding 'organization_ids' column to 'users' if not present...");
    await client.query(`
      ALTER TABLE users ADD COLUMN IF NOT EXISTS organization_ids BIGINT[];
    `);

    console.log("Creating 'user_organizations' table if not present...");
    await client.query(`
      CREATE TABLE IF NOT EXISTS user_organizations (
        id SERIAL PRIMARY KEY,
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        organization_id BIGINT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE (user_id, organization_id)
      );
      CREATE INDEX IF NOT EXISTS idx_user_organizations_user_id ON user_organizations (user_id);
      CREATE INDEX IF NOT EXISTS idx_user_organizations_org_id ON user_organizations (organization_id);
    `);

    // Backfill user_organizations from existing users.organization_id
    await client.query(`
      INSERT INTO user_organizations (user_id, organization_id)
      SELECT id, organization_id FROM users
      WHERE organization_id IS NOT NULL
      ON CONFLICT (user_id, organization_id) DO NOTHING;
    `);

    // Backfill organization_ids on users table
    await client.query(`
      UPDATE users
      SET organization_ids = ARRAY[organization_id]
      WHERE organization_ids IS NULL AND organization_id IS NOT NULL;
    `);

    console.log('✅ Database tables created successfully.');
  } catch (err) {
    console.error('❌ Error creating database tables:', err);
  } finally {
    client.release();
    await pool.end();
  }
}

initDB();
