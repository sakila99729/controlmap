import { pool } from '../lib/db';

export class OrganizationFramework {
  static async sync() {
    const client = await pool.connect();
    try {
      // 1. organization_frameworks
      let check = await client.query(`SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'organization_frameworks');`);
      if (check.rows[0].exists) {
        console.log('✅ Table "organization_frameworks" already exists.');
      } else {
        await client.query(`
          CREATE TABLE organization_frameworks (
            id SERIAL PRIMARY KEY,
            organization_id BIGINT REFERENCES organizations(id) ON DELETE CASCADE,
            api_framework_id VARCHAR(100),
            framework_name VARCHAR(500),
            compliance_score NUMERIC(10, 2),
            score_label VARCHAR(100),
            api_updated_at TIMESTAMP,
            record_date DATE DEFAULT CURRENT_DATE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(organization_id, api_framework_id, record_date)
          );
        `);
        console.log('✨ Table "organization_frameworks" created successfully.');
      }

      // 2. framework_compliance_breakdowns
      check = await client.query(`SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'framework_compliance_breakdowns');`);
      if (check.rows[0].exists) {
        console.log('✅ Table "framework_compliance_breakdowns" already exists.');
      } else {
        await client.query(`
          CREATE TABLE framework_compliance_breakdowns (
            id SERIAL PRIMARY KEY,
            org_framework_id INTEGER REFERENCES organization_frameworks(id) ON DELETE CASCADE,
            compliant INTEGER,
            in_review INTEGER,
            not_applicable INTEGER,
            not_assessed INTEGER,
            not_compliant INTEGER,
            partially_compliant INTEGER,
            compliance_achieved_percentage NUMERIC(10, 2),
            total INTEGER,
            breakdown_updated_at TIMESTAMP,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(org_framework_id)
          );
        `);
        console.log('✨ Table "framework_compliance_breakdowns" created successfully.');
      }

      // 3. framework_assessment_breakdowns
      check = await client.query(`SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'framework_assessment_breakdowns');`);
      if (check.rows[0].exists) {
        console.log('✅ Table "framework_assessment_breakdowns" already exists.');
      } else {
        await client.query(`
          CREATE TABLE framework_assessment_breakdowns (
            id SERIAL PRIMARY KEY,
            org_framework_id INTEGER REFERENCES organization_frameworks(id) ON DELETE CASCADE,
            yes INTEGER,
            no INTEGER,
            partially INTEGER,
            not_answered INTEGER,
            not_applicable INTEGER,
            answering_percentage NUMERIC(10, 2),
            total INTEGER,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(org_framework_id)
          );
        `);
        console.log('✨ Table "framework_assessment_breakdowns" created successfully.');
      }
    } catch (error) {
      console.error('❌ Error syncing framework tables:', error);
    } finally {
      client.release();
    }
  }
}
