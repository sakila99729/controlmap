import { pool } from '../lib/db';

// CreateOrganizationLevel type: used for input when creating a new level (no auto-generated id)
export type CreateOrganizationLevel = {
  level_name: string;
  rank_order: number;
  description?: string | null;
};

export class OrganizationLevel {
  id?: number;
  level_name: string;
  rank_order: number;
  description?: string | null;

  constructor(data: { id?: number; level_name: string; rank_order: number; description?: string | null }) {
    this.id = data.id;
    this.level_name = data.level_name;
    this.rank_order = data.rank_order;
    this.description = data.description || null;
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
          WHERE table_name = 'organization_levels'
        );
      `);

      if (check.rows[0].exists) {
        console.log('✅ Table "organization_levels" already exists.');
      } else {
        await client.query(`
          CREATE TABLE organization_levels (
            id SERIAL PRIMARY KEY,
            level_name VARCHAR(50) NOT NULL,
            rank_order INT NOT NULL,
            description VARCHAR(255)
          );
        `);
        console.log('✨ Table "organization_levels" created successfully.');
      }
    } catch (error) {
      console.error('❌ Error syncing "organization_levels" table:', error);
    } finally {
      client.release();
    }
  }
}
