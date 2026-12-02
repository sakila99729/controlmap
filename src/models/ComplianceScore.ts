import { pool } from '../lib/db';

export class ComplianceScore {
  static async sync() {
    const client = await pool.connect();
    try {
      // 1. compliance_scores
      let check = await client.query(`SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'compliance_scores');`);
      if (check.rows[0].exists) {
        console.log('✅ Table "compliance_scores" already exists.');
      } else {
        await client.query(`
          CREATE TABLE compliance_scores (
            id SERIAL PRIMARY KEY,
            organization_id BIGINT REFERENCES organizations(id) ON DELETE CASCADE,
            overall_score INTEGER,
            score_label VARCHAR(100),
            api_updated_at TIMESTAMP,
            record_date DATE DEFAULT CURRENT_DATE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(organization_id, record_date)
          );
        `);
        console.log('✨ Table "compliance_scores" created successfully.');
      }

      // 2. compliance_score_trends
      check = await client.query(`SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'compliance_score_trends');`);
      if (check.rows[0].exists) {
        console.log('✅ Table "compliance_score_trends" already exists.');
      } else {
        await client.query(`
          CREATE TABLE compliance_score_trends (
            id SERIAL PRIMARY KEY,
            compliance_score_id INTEGER REFERENCES compliance_scores(id) ON DELETE CASCADE,
            last_30_days INTEGER,
            last_60_days INTEGER,
            last_90_days INTEGER,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(compliance_score_id)
          );
        `);
        console.log('✨ Table "compliance_score_trends" created successfully.');
      }
    } catch (error) {
      console.error('❌ Error syncing compliance tables:', error);
    } finally {
      client.release();
    }
  }
}
