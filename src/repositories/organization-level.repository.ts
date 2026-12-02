import { pool } from '../lib/db';
import { OrganizationLevel } from '../models/OrganizationLevel';
import { CreateOrganizationLevelInput, UpdateOrganizationLevelInput } from '../dto/organization-level.dto';

export class OrganizationLevelRepository {
  async findAll(): Promise<OrganizationLevel[]> {
    const { rows } = await pool.query('SELECT * FROM organization_levels ORDER BY rank_order ASC');
    return rows.map((row) => new OrganizationLevel(row));
  }

  async create(data: CreateOrganizationLevelInput): Promise<OrganizationLevel> {
    const { level_name, rank_order, description } = data;
    const { rows } = await pool.query(
      `INSERT INTO organization_levels (level_name, rank_order, description)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [level_name, rank_order, description]
    );
    return new OrganizationLevel(rows[0]);
  }

  async update(id: number, data: UpdateOrganizationLevelInput): Promise<OrganizationLevel | null> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (data.level_name !== undefined) {
      fields.push(`level_name = $${paramIndex++}`);
      values.push(data.level_name);
    }
    if (data.rank_order !== undefined) {
      fields.push(`rank_order = $${paramIndex++}`);
      values.push(data.rank_order);
    }
    if (data.description !== undefined) {
      fields.push(`description = $${paramIndex++}`);
      values.push(data.description);
    }

    if (fields.length === 0) {
      const { rows } = await pool.query('SELECT * FROM organization_levels WHERE id = $1', [id]);
      if (rows.length === 0) return null;
      return new OrganizationLevel(rows[0]);
    }

    values.push(id);
    
    const query = `
      UPDATE organization_levels
      SET ${fields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING *
    `;

    const { rows } = await pool.query(query, values);
    if (rows.length === 0) {
      return null;
    }
    return new OrganizationLevel(rows[0]);
  }

  async delete(id: number): Promise<boolean> {
    const { rowCount } = await pool.query(
      'DELETE FROM organization_levels WHERE id = $1',
      [id]
    );
    return (rowCount ?? 0) > 0;
  }
}

export const organizationLevelRepository = new OrganizationLevelRepository();
