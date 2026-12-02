const { Pool } = require('./node_modules/pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function run() {
  const fks = await pool.query(`
    SELECT tc.table_name, kcu.column_name, ccu.table_name AS foreign_table_name, rc.delete_rule 
    FROM information_schema.table_constraints AS tc 
    JOIN information_schema.key_column_usage AS kcu ON tc.constraint_name = kcu.constraint_name 
    JOIN information_schema.constraint_column_usage AS ccu ON ccu.constraint_name = tc.constraint_name 
    JOIN information_schema.referential_constraints AS rc ON rc.constraint_name = tc.constraint_name 
    WHERE ccu.table_name = 'organizations';
  `);
  console.log(JSON.stringify(fks.rows, null, 2));
  await pool.end();
}

run();
