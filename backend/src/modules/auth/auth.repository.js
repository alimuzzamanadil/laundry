import { query } from '../../config/db.js';

export const authRepository = {
  async findByEmail(email) {
    const res = await query('SELECT * FROM users WHERE email = $1', [email]);
    return res.rows[0];
  },

  async findById(id) {
    const res = await query(
      `SELECT id, name, email, phone, role, branch_id, is_active, address, vehicle_type, service_area, created_at
       FROM users WHERE id = $1`,
      [id]
    );
    return res.rows[0];
  },

  async create({
    name,
    email,
    passwordHash,
    phone,
    role = 'CUSTOMER',
    branch_id = null,
    address = null,
    vehicle_type = null,
    service_area = null,
  }) {
    const res = await query(
      `INSERT INTO users (name, email, password_hash, phone, role, branch_id, address, vehicle_type, service_area)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id, name, email, phone, role, branch_id, is_active, address, vehicle_type, service_area, created_at`,
      [name, email, passwordHash, phone || null, role, branch_id || null, address || null, vehicle_type || null, service_area || null]
    );
    return res.rows[0];
  },

  async updateProfile(id, { name, phone, address }) {
    const res = await query(
      `UPDATE users
       SET name = COALESCE($2, name),
           phone = COALESCE($3, phone),
           address = COALESCE($4, address),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING id, name, email, phone, role, branch_id, is_active, address, vehicle_type, service_area, created_at`,
      [id, name ?? null, phone ?? null, address ?? null]
    );
    return res.rows[0];
  },
};
