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

async function seedDB() {
  const client = await pool.connect();
  try {
    console.log('Connected to the database. Starting seeding...');

    console.log('Cleaning up existing data...');
    await client.query('DELETE FROM users;');
    await client.query('DELETE FROM user_roles;');
    await client.query('DELETE FROM organizations;');
    await client.query('DELETE FROM organization_levels;');
    
    // Reset sequences for auto-incrementing IDs if necessary
    await client.query('ALTER SEQUENCE organization_levels_id_seq RESTART WITH 1;');
    await client.query('ALTER SEQUENCE organizations_id_seq RESTART WITH 1;');
    await client.query('ALTER SEQUENCE user_roles_id_seq RESTART WITH 1;');

    console.log('Inserting user roles...');
    const rolesResult = await client.query(`
      INSERT INTO user_roles (name, description) VALUES
      ('Admin', 'Administrator with full system privileges'),
      ('User', 'Standard user with organization-scoped access')
      RETURNING id, name;
    `);

    const roleMap = rolesResult.rows.reduce((acc, row) => {
      acc[row.name.toLowerCase()] = row.id;
      return acc;
    }, {});

    console.log('Inserting organization levels...');
    const orgLevelsResult = await client.query(`
      INSERT INTO organization_levels (level_name, rank_order, description) VALUES
      ('Level 1', 1, 'Top level organization'),
      ('Level 2', 2, 'Second level organization'),
      ('Level 3', 3, 'Third level organization')
      RETURNING id, level_name;
    `);

    const levels = orgLevelsResult.rows.reduce((acc, row) => {
      acc[row.level_name] = row.id;
      return acc;
    }, {});

    console.log('Inserting organizations...');
    // Level 1 Organizations
    const acmeCorpResult = await client.query(`
      INSERT INTO organizations (name, code, level_id, parent_id, lineage_path, url_connection_name, status) VALUES
      ('Acme Corp', 'ACME', $1, NULL, '/ACME', 'acme-corp-db', 'Active')
      RETURNING id;
    `, [levels['Level 1']]);
    
    const globexResult = await client.query(`
      INSERT INTO organizations (name, code, level_id, parent_id, lineage_path, url_connection_name, status) VALUES
      ('Globex Corporation', 'GLOBEX', $1, NULL, '/GLOBEX', 'globex-primary', 'Active')
      RETURNING id;
    `, [levels['Level 1']]);

    const acmeId = acmeCorpResult.rows[0].id;
    const globexId = globexResult.rows[0].id;

    // Level 2 Organizations
    const level2Result = await client.query(`
      INSERT INTO organizations (name, code, level_id, parent_id, lineage_path, url_connection_name, status) VALUES
      ('Acme Labs', 'ACME-LABS', $1, $2, '/ACME/ACME-LABS', 'acme-labs-conn', 'Active'),
      ('Acme Manufacturing', 'ACME-MFG', $1, $2, '/ACME/ACME-MFG', NULL, 'Active'),
      ('Globex IT', 'GLOBEX-IT', $1, $3, '/GLOBEX/GLOBEX-IT', 'globex-it-conn', 'Active')
      RETURNING id, code;
    `, [levels['Level 2'], acmeId, globexId]);

    const acmeLabsId = level2Result.rows.find(r => r.code === 'ACME-LABS').id;

    console.log('Inserting seed users...');
    // Default bcrypt hash for 'Password123!' (bcrypt 10 rounds)
    const defaultPasswordHash = '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi';

    await client.query(`
      INSERT INTO users (email, password_hash, full_name, organization_id, role_id, role, status) VALUES
      ('admin@acme.com', $1, 'Acme Administrator', $2, $5, 'Admin', 'active'),
      ('member@acme.com', $1, 'Acme Team Member', $3, $6, 'User', 'active'),
      ('admin@globex.com', $1, 'Globex Administrator', $4, $5, 'Admin', 'active');
    `, [defaultPasswordHash, acmeId, acmeLabsId, globexId, roleMap['admin'], roleMap['user']]);

    console.log('✅ Database seeded successfully.');
  } catch (err) {
    console.error('❌ Error seeding database:', err);
  } finally {
    client.release();
    await pool.end();
  }
}

seedDB();
