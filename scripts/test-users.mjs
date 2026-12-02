import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

async function check() {
  const sql = `
    SELECT 
      u.id,
      u.email,
      u.full_name,
      u.organization_id,
      u.organization_ids,
      u.role_id,
      u.role,
      u.status,
      u.created_at,
      u.updated_at,
      r.name AS role_name,
      r.description AS role_description,
      o.name AS organization_name,
      o.code AS organization_code
    FROM users u
    LEFT JOIN user_roles r ON u.role_id = r.id
    LEFT JOIN organizations o ON u.organization_id = o.id
    ORDER BY u.created_at ASC
  `;
  const { rows } = await pool.query(sql);
  console.log('Query result rows count:', rows.length);
  console.log('Query result rows:', rows);
  await pool.end();
}
check();
