import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

async function check() {
  const query = `
    WITH RECURSIVE descendants AS (
      SELECT id, parent_id, name FROM organizations WHERE id = $1
      UNION ALL
      SELECT o.id, o.parent_id, o.name FROM organizations o
      INNER JOIN descendants d ON o.parent_id::text = d.id::text
    )
    SELECT id, name FROM descendants;
  `;
  const res12 = await pool.query(query, ['12']);
  console.log('Descendants of 12 (SUB COMPANY):', res12.rows);
  const res11 = await pool.query(query, ['11']);
  console.log('Descendants of 11 (MAIN COMPANY):', res11.rows);
  await pool.end();
}
check();
