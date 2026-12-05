import bcrypt from 'bcryptjs';
import { query } from '../../config/db.js';
import { AppError } from '../../shared/utils/AppError.js';
import { USER_ROLES } from '../../shared/constants/orderStatus.js';

export const deliveryStaffService = {
  async listByBranch(branchId) {
    const params = [];
    let branchFilter = '';
    if (branchId) {
      params.push(branchId);
      branchFilter = 'AND u.branch_id = $1';
    }
    const res = await query(
      `SELECT u.id, u.name, u.email, u.phone, u.vehicle_type, u.branch_id, u.is_active, u.created_at,
              (SELECT COUNT(*) FROM logistics_assignments la
               WHERE la.staff_id = u.id AND la.status IN ('ASSIGNED', 'IN_PROGRESS'))::int AS active_assignments
       FROM users u
       WHERE u.role = 'STAFF' ${branchFilter}
       ORDER BY u.name ASC`,
      params
    );
    return res.rows;
  },

  async createForBranch(branchId, data) {
    if (!branchId) throw new AppError('Branch ID is required to create delivery staff.', 400);
    const existing = await query('SELECT id FROM users WHERE email = $1', [data.email]);
    if (existing.rows[0]) {
      throw new AppError('Email is already registered.', 409);
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(data.password, salt);

    const res = await query(
      `INSERT INTO users (name, email, password_hash, phone, role, branch_id, vehicle_type, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE)
       RETURNING id, name, email, phone, role, branch_id, vehicle_type, is_active, created_at`,
      [data.name, data.email, passwordHash, data.phone || null, USER_ROLES.STAFF, branchId, data.vehicle_type || null]
    );
    return res.rows[0];
  },

  async updateStaff(staffId, branchId, data) {
    const check = await query('SELECT id, branch_id, role FROM users WHERE id = $1 AND role = $2', [
      staffId,
      USER_ROLES.STAFF,
    ]);
    const target = check.rows[0];
    if (!target) throw new AppError('Delivery staff member not found.', 404);
    if (branchId && target.branch_id !== branchId) {
      throw new AppError('Forbidden: Staff member belongs to another branch.', 403);
    }

    const res = await query(
      `UPDATE users
       SET name = COALESCE($2, name),
           phone = COALESCE($3, phone),
           vehicle_type = COALESCE($4, vehicle_type),
           is_active = COALESCE($5, is_active),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING id, name, email, phone, role, branch_id, vehicle_type, is_active`,
      [staffId, data.name ?? null, data.phone ?? null, data.vehicle_type ?? null, data.is_active ?? null]
    );
    return res.rows[0];
  },
};
