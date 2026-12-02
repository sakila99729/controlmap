import { pool } from '../lib/db';

export class RiskScore {
  static async sync() {
    const client = await pool.connect();
    try {
      // 1. risk_scores
      let check = await client.query(`SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'risk_scores');`);
      if (check.rows[0].exists) {
        console.log('✅ Table "risk_scores" already exists.');
      } else {
        await client.query(`
          CREATE TABLE risk_scores (
            id SERIAL PRIMARY KEY,
            organization_id BIGINT REFERENCES organizations(id) ON DELETE CASCADE,
            overall_score INTEGER,
            risk_level VARCHAR(100),
            api_updated_at TIMESTAMP,
            record_date DATE DEFAULT CURRENT_DATE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(organization_id, record_date)
          );
        `);
        console.log('✨ Table "risk_scores" created successfully.');
      }

      // 2. risk_score_breakdowns
      check = await client.query(`SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'risk_score_breakdowns');`);
      if (check.rows[0].exists) {
        console.log('✅ Table "risk_score_breakdowns" already exists.');
      } else {
        await client.query(`
          CREATE TABLE risk_score_breakdowns (
            id SERIAL PRIMARY KEY,
            risk_score_id INTEGER REFERENCES risk_scores(id) ON DELETE CASCADE,
            low INTEGER,
            medium INTEGER,
            high INTEGER,
            severe INTEGER,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(risk_score_id)
          );
        `);
        console.log('✨ Table "risk_score_breakdowns" created successfully.');
      }
    } catch (error) {
      console.error('❌ Error syncing risk score tables:', error);
    } finally {
      client.release();
    }
  }
}
