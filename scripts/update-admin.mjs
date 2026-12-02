import pg from 'pg';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function run() {
  try {
    const res = await pool.query(
      "UPDATE users SET role_id = 1, role = 'Admin' WHERE email = 'sakila@admin.lk' RETURNING email, role_id, role"
    );
    console.log('User updated successfully:', res.rows[0]);
  } catch (err) {
    console.error('Update error:', err);
  } finally {
    await pool.end();
  }
}

run();
