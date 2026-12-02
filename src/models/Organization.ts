import { pool } from '../lib/db';

// CreateOrganization type: used for input when creating a new organization (no auto-generated id)
export type CreateOrganization = {
  name: string;
  code: string;
  level_id: number;
  parent_id?: string | null;
  lineage_path?: string | null;
  url_connection_name?: string | null;
  status: string;
};

export class Organization {
  id?: string;
  name: string;
  code: string;
  level_id: number;
  parent_id?: string | null;
  lineage_path?: string | null;
  url_connection_name?: string | null;
  status: string;

  constructor(data: {
    id?: string;
    name: string;
    code: string;
    level_id: number;
    parent_id?: string | null;
    lineage_path?: string | null;
    url_connection_name?: string | null;
    status: string;
  }) {
    this.id = data.id;
    this.name = data.name;
    this.code = data.code;
    this.level_id = data.level_id;
    this.parent_id = data.parent_id || null;
    this.lineage_path = data.lineage_path || null;
    this.url_connection_name = data.url_connection_name || null;
    this.status = data.status;
  }

  /**
   * Automatically creates the table if it doesn't exist.
   * Logs whether it was created or already existed.
   */
  static async sync() {
    const client = await pool.connect();
    try {
      const check = await client.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_name = 'organizations'
        );
      `);

      if (check.rows[0].exists) {
        console.log('✅ Table "organizations" already exists.');
        await client.query(`
          ALTER TABLE organizations 
          ADD COLUMN IF NOT EXISTS url_connection_name VARCHAR(255);
        `);
      } else {
        await client.query(`
          CREATE TABLE organizations (
            id BIGSERIAL PRIMARY KEY,
            name VARCHAR(150) NOT NULL,
            code VARCHAR(50) UNIQUE NOT NULL,
            level_id INT REFERENCES organization_levels(id) ON DELETE RESTRICT,
            parent_id BIGINT REFERENCES organizations(id) ON DELETE SET NULL,
            lineage_path VARCHAR(500),
            url_connection_name VARCHAR(255),
            status VARCHAR(20) NOT NULL
          );
        `);
        console.log('✨ Table "organizations" created successfully.');
      }
    } catch (error) {
      console.error('❌ Error syncing "organizations" table:', error);
    } finally {
      client.release();
    }
  }
}
