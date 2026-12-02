import { Pool, types } from 'pg';

// Parse Postgres DATE (OID 1082) as a raw YYYY-MM-DD string to prevent timezone offset shifts
types.setTypeParser(1082, (val: string) => val);

// Cache the pool in development to prevent connection exhaustion 
// during Hot Module Replacement (HMR) in Next.js
const globalForPg = global as unknown as { pgPool: Pool };

export const pool =
  globalForPg.pgPool ||
  new Pool({
    connectionString: process.env.DATABASE_URL,
    // Adjust pool settings based on your requirements
    max: 10, // Maximum number of clients in the pool
    idleTimeoutMillis: 30000, // Close idle clients after 30 seconds
    connectionTimeoutMillis: 2000, // Return an error after 2 seconds if connection could not be established
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPg.pgPool = pool;
}

/**
 * Convenience method for executing simple queries.
 * For transactions or more complex client logic, use pool.connect() directly.
 */
export const query = (text: string, params?: any[]) => {
  return pool.query(text, params);
};
