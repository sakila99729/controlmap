import { pool } from '../lib/db';
import { Organization } from '../models/Organization';
import { CreateOrganizationInput, UpdateOrganizationInput } from '../dto/organization.dto';

export class OrganizationRepository {
  async findAll(): Promise<Organization[]> {
    const { rows } = await pool.query('SELECT * FROM organizations ORDER BY id ASC');
    return rows.map((row) => new Organization(row));
  }

  async findById(id: string): Promise<Organization | null> {
    const { rows } = await pool.query('SELECT * FROM organizations WHERE id = $1', [id]);
    if (rows.length === 0) return null;
    return new Organization(rows[0]);
  }

  async create(data: CreateOrganizationInput): Promise<Organization> {
    const { name, code, level_id, parent_id, lineage_path, url_connection_name, status } = data;
    const { rows } = await pool.query(
      `INSERT INTO organizations (name, code, level_id, parent_id, lineage_path, url_connection_name, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        name,
        code,
        level_id,
        parent_id || null,
        lineage_path || null,
        url_connection_name || null,
        status,
      ]
    );
    return new Organization(rows[0]);
  }

  async update(id: string, data: UpdateOrganizationInput): Promise<Organization | null> {
    const fields = [];
    const values: any[] = [];
    let queryIndex = 1;

    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined) {
        const val = (key === 'url_connection_name' && value === '') ? null : value;
        fields.push(`${key} = $${queryIndex}`);
        values.push(val);
        queryIndex++;
      }
    }

    if (fields.length === 0) {
      return this.findById(id);
    }

    values.push(id);
    const query = `
      UPDATE organizations
      SET ${fields.join(', ')}
      WHERE id = $${queryIndex}
      RETURNING *
    `;

    const { rows } = await pool.query(query, values);
    if (rows.length === 0) return null;
    return new Organization(rows[0]);
  }

  async delete(id: string): Promise<boolean> {
    const { rowCount } = await pool.query('DELETE FROM organizations WHERE id = $1', [id]);
    return (rowCount ?? 0) > 0;
  }
}

export const organizationRepository = new OrganizationRepository();
