import { pool } from '../lib/db';

export class WorkProgress {
  static async sync() {
    const client = await pool.connect();
    try {
      // 1. work_progress_evidence
      let check = await client.query(`SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'work_progress_evidence');`);
      if (check.rows[0].exists) {
        console.log('✅ Table "work_progress_evidence" already exists.');
      } else {
        await client.query(`
          CREATE TABLE work_progress_evidence (
            id SERIAL PRIMARY KEY,
            organization_id BIGINT REFERENCES organizations(id) ON DELETE CASCADE,
            completed INTEGER,
            review INTEGER,
            in_progress INTEGER,
            not_started INTEGER,
            not_applicable INTEGER,
            total INTEGER,
            completion_percentage NUMERIC(10, 2),
            record_date DATE DEFAULT CURRENT_DATE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(organization_id, record_date)
          );
        `);
        console.log('✨ Table "work_progress_evidence" created successfully.');
      }

      // 2. client_controls
      check = await client.query(`SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'client_controls');`);
      if (check.rows[0].exists) {
        console.log('✅ Table "client_controls" already exists.');
      } else {
        await client.query(`
          CREATE TABLE client_controls (
            id SERIAL PRIMARY KEY,
            organization_id BIGINT REFERENCES organizations(id) ON DELETE CASCADE,
            implemented INTEGER,
            partially_implemented INTEGER,
            not_implemented INTEGER,
            in_progress INTEGER,
            alternative_implementation INTEGER,
            not_applicable INTEGER,
            total INTEGER,
            implementation_percentage NUMERIC(10, 2),
            record_date DATE DEFAULT CURRENT_DATE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(organization_id, record_date)
          );
        `);
        console.log('✨ Table "client_controls" created successfully.');
      }

      // 3. action_items
      check = await client.query(`SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'action_items');`);
      if (check.rows[0].exists) {
        console.log('✅ Table "action_items" already exists.');
      } else {
        await client.query(`
          CREATE TABLE action_items (
            id SERIAL PRIMARY KEY,
            organization_id BIGINT REFERENCES organizations(id) ON DELETE CASCADE,
            completed INTEGER,
            review INTEGER,
            in_progress INTEGER,
            not_started INTEGER,
            not_applicable INTEGER,
            total INTEGER,
            completion_percentage NUMERIC(10, 2),
            record_date DATE DEFAULT CURRENT_DATE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(organization_id, record_date)
          );
        `);
        console.log('✨ Table "action_items" created successfully.');
      }

      // 4. client_assessments
      check = await client.query(`SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'client_assessments');`);
      if (check.rows[0].exists) {
        console.log('✅ Table "client_assessments" already exists.');
      } else {
        await client.query(`
          CREATE TABLE client_assessments (
            id SERIAL PRIMARY KEY,
            organization_id BIGINT REFERENCES organizations(id) ON DELETE CASCADE,
            yes INTEGER,
            no INTEGER,
            partially INTEGER,
            not_answered INTEGER,
            not_applicable INTEGER,
            total INTEGER,
            answering_percentage NUMERIC(10, 2),
            record_date DATE DEFAULT CURRENT_DATE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(organization_id, record_date)
          );
        `);
        console.log('✨ Table "client_assessments" created successfully.');
      }

      // 5. client_documents
      check = await client.query(`SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'client_documents');`);
      if (check.rows[0].exists) {
        console.log('✅ Table "client_documents" already exists.');
      } else {
        await client.query(`
          CREATE TABLE client_documents (
            id SERIAL PRIMARY KEY,
            organization_id BIGINT REFERENCES organizations(id) ON DELETE CASCADE,
            approved INTEGER,
            in_review INTEGER,
            ready_for_approval INTEGER,
            in_progress INTEGER,
            draft INTEGER,
            total INTEGER,
            approved_percentage NUMERIC(10, 2),
            record_date DATE DEFAULT CURRENT_DATE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(organization_id, record_date)
          );
        `);
        console.log('✨ Table "client_documents" created successfully.');
      }
    } catch (error) {
      console.error('❌ Error syncing work progress tables:', error);
    } finally {
      client.release();
    }
  }
}
