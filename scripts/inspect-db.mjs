import pg from 'pg';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const { Pool } = pg;
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function run() {
  await pool.query(`ALTER TABLE compliance_scores ALTER COLUMN overall_score TYPE NUMERIC(10, 2);`);
  await pool.query(`ALTER TABLE risk_scores ALTER COLUMN overall_score TYPE NUMERIC(10, 2);`);
  console.log('✅ Altered columns overall_score to NUMERIC(10, 2) successfully');
  await pool.end();
}

run().catch(console.error);
