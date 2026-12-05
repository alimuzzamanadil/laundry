import { pool, query } from '../../config/db.js';

const BRANCH_SHOPS_SELECT = `
  COALESCE(
    (
      SELECT json_agg(
        json_build_object(
          'id', sh.id,
          'name', sh.name,
          'location', sh.location,
          'phone', sh.phone,
          'status', sh.status,
          'is_active', sh.is_active
        )
        ORDER BY sh.name ASC
      )
      FROM shops sh
      WHERE sh.branch_id = b.id
    ),
    '[]'::json
  ) AS shops
`;

export const branchesRepository = {
  async findAll({ status } = {}) {
    let sql = `
      SELECT b.*,
             u.name AS manager_name,
             u.email AS manager_email,
             u.phone AS manager_phone,
             ${BRANCH_SHOPS_SELECT}
      FROM branches b
      LEFT JOIN users u ON b.manager_id = u.id
    `;
    const params = [];
    if (status) {
      params.push(status);
      sql += ' WHERE b.status = $1';
    }
    sql += ' ORDER BY b.created_at DESC';
    const res = await query(sql, params);
    return res.rows;
  },

  async findById(id) {
    const res = await query(
      `SELECT b.*,
              u.name AS manager_name,
              u.email AS manager_email,
              u.phone AS manager_phone,
              ${BRANCH_SHOPS_SELECT}
       FROM branches b
       LEFT JOIN users u ON b.manager_id = u.id
       WHERE b.id = $1`,
      [id]
    );
    return res.rows[0];
  },

  async findActiveBranches() {
    const res = await query(
      `SELECT id, name, address, phone, email, manager_id, latitude, longitude, service_polygon, status
       FROM branches
       WHERE status = 'ACTIVE'`
    );
    return res.rows;
  },

  async create(data) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const res = await client.query(
        `INSERT INTO branches (name, address, phone, email, manager_id, latitude, longitude, service_polygon, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9)
         RETURNING *`,
        [
          data.name,
          data.address,
          data.phone,
          data.email || null,
          data.manager_id || null,
          data.latitude,
          data.longitude,
          JSON.stringify(data.service_polygon),
          data.status || 'ACTIVE',
        ]
      );
      const branch = res.rows[0];

      if (data.manager_id) {
        await client.query(
          `UPDATE branches SET manager_id = NULL WHERE manager_id = $1 AND id != $2`,
          [data.manager_id, branch.id]
        );
        await client.query(
          `UPDATE users SET branch_id = $1, role = 'BRANCH_MANAGER', updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
          [branch.id, data.manager_id]
        );
      }

      await client.query('COMMIT');
      return this.findById(branch.id);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async update(id, data) {
    const res = await query(
      `UPDATE branches
       SET name = COALESCE($2, name),
           address = COALESCE($3, address),
           phone = COALESCE($4, phone),
           email = COALESCE($5, email),
           latitude = COALESCE($6, latitude),
           longitude = COALESCE($7, longitude),
           service_polygon = COALESCE($8::jsonb, service_polygon),
           status = COALESCE($9, status),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING *`,
      [
        id,
        data.name ?? null,
        data.address ?? null,
        data.phone ?? null,
        data.email ?? null,
        data.latitude ?? null,
        data.longitude ?? null,
        data.service_polygon ? JSON.stringify(data.service_polygon) : null,
        data.status ?? null,
      ]
    );
    return res.rows[0] ? this.findById(id) : null;
  },

  async assignManager(branchId, managerId) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const existing = await client.query('SELECT id, manager_id FROM branches WHERE id = $1', [branchId]);
      if (!existing.rows[0]) {
        await client.query('ROLLBACK');
        return null;
      }

      const prevManagerId = existing.rows[0].manager_id;
      if (prevManagerId && prevManagerId !== managerId) {
        await client.query(
          `UPDATE users SET branch_id = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = $1 AND branch_id = $2`,
          [prevManagerId, branchId]
        );
      }

      if (managerId) {
        await client.query(
          `UPDATE branches SET manager_id = NULL WHERE manager_id = $1 AND id != $2`,
          [managerId, branchId]
        );
        await client.query(
          `UPDATE users SET branch_id = $1, role = 'BRANCH_MANAGER', updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
          [branchId, managerId]
        );
      }

      await client.query(
        `UPDATE branches SET manager_id = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
        [branchId, managerId || null]
      );

      await client.query('COMMIT');
      return this.findById(branchId);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },
};
