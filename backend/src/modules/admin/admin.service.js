import bcrypt from 'bcryptjs';
import { pool, query } from '../../config/db.js';
import { ordersRepository } from '../orders/orders.repository.js';
import { authRepository } from '../auth/auth.repository.js';
import { AppError } from '../../shared/utils/AppError.js';
import { USER_ROLES } from '../../shared/constants/orderStatus.js';

export const adminService = {
  async getDashboardStats() {
    const revenueRes = await query(
      "SELECT COALESCE(SUM(total_amount), 0) as total_revenue FROM orders WHERE status != 'CANCELLED'"
    );
    const activeOrdersRes = await query(
      "SELECT COUNT(*) as active_count FROM orders WHERE status NOT IN ('DELIVERED', 'CANCELLED')"
    );
    const completedOrdersRes = await query(
      "SELECT COUNT(*) as completed_count FROM orders WHERE status = 'DELIVERED'"
    );
    const totalCustomersRes = await query(
      "SELECT COUNT(*) as customer_count FROM users WHERE role = 'CUSTOMER'"
    );
    const statusDistributionRes = await query(
      "SELECT status, COUNT(*) as count FROM orders GROUP BY status"
    );

    return {
      totalRevenue: parseFloat(revenueRes.rows[0].total_revenue),
      activeOrders: parseInt(activeOrdersRes.rows[0].active_count, 10),
      completedOrders: parseInt(completedOrdersRes.rows[0].completed_count, 10),
      totalCustomers: parseInt(totalCustomersRes.rows[0].customer_count, 10),
      statusBreakdown: statusDistributionRes.rows,
    };
  },

  async getAllOrders({ status, search } = {}) {
    let sql = `SELECT o.*,
                      u.name as customer_name, u.email as customer_email, u.phone as customer_phone,
                      b.name as branch_name,
                      sh.name as shop_name
               FROM orders o
               JOIN users u ON o.user_id = u.id
               LEFT JOIN branches b ON o.branch_id = b.id
               LEFT JOIN shops sh ON o.shop_id = sh.id`;
    const params = [];
    const conditions = [];

    if (status) {
      params.push(status);
      conditions.push(`o.status = $${params.length}`);
    }

    if (search) {
      params.push(`%${search}%`);
      conditions.push(`(u.name ILIKE $${params.length} OR u.email ILIKE $${params.length} OR o.id::text ILIKE $${params.length})`);
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    sql += ' ORDER BY o.created_at DESC';
    const res = await query(sql, params);
    return res.rows;
  },

  async updateOrderStatus(orderId, status, notes, adminId) {
    return ordersRepository.updateStatus(orderId, status, notes, adminId);
  },

  async getStaffList() {
    const res = await query(
      "SELECT id, name, email, phone FROM users WHERE role = 'STAFF' ORDER BY name ASC"
    );
    return res.rows;
  },

  async createStaff({ name, email, password, phone }) {
    const existing = await authRepository.findByEmail(email);
    if (existing) {
      throw new AppError('Email is already registered.', 409);
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    return authRepository.create({
      name,
      email,
      passwordHash,
      phone,
      role: USER_ROLES.STAFF,
    });
  },

  async getManagerList() {
    const res = await query(
      `SELECT u.id, u.name, u.email, u.phone, u.branch_id, u.is_active, b.name AS branch_name
       FROM users u
       LEFT JOIN branches b ON u.branch_id = b.id
       WHERE u.role = 'BRANCH_MANAGER'
       ORDER BY u.name ASC`
    );
    return res.rows;
  },

  async createManager({ name, email, password, phone, branch_id }) {
    const existing = await authRepository.findByEmail(email);
    if (existing) {
      throw new AppError('Email is already registered.', 409);
    }
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const manager = await authRepository.create({
      name,
      email,
      passwordHash,
      phone,
      role: USER_ROLES.BRANCH_MANAGER,
    });

    if (branch_id) {
      const { branchesRepository } = await import('../branches/branches.repository.js');
      await branchesRepository.assignManager(branch_id, manager.id);
      manager.branch_id = branch_id;
    }

    return manager;
  },

  async getShopRequests({ status } = {}) {
    let sql = `
      SELECT sh.*,
        u.name as owner_name,
        u.email as owner_email,
        b.name as branch_name,
        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
                'service_id', ss.service_id,
                'name', s.name,
                'category', s.category,
                'unit_type', s.unit_type,
                'price', ss.price::float8,
                'turnaround', ss.turnaround
              )
              ORDER BY s.name ASC
            )
            FROM shop_services ss
            JOIN services s ON ss.service_id = s.id
            WHERE ss.shop_id = sh.id
          ),
          '[]'::json
        ) AS services
      FROM shops sh
      LEFT JOIN users u ON sh.owner_id = u.id
      LEFT JOIN branches b ON sh.branch_id = b.id
    `;
    const params = [];
    if (status) {
      params.push(status);
      sql += ` WHERE sh.status = $1`;
    }
    sql += ` ORDER BY CASE WHEN sh.status = 'PENDING' THEN 0 ELSE 1 END, sh.created_at DESC`;
    const res = await query(sql, params);
    return res.rows;
  },

  async approveShop(shopId, branchId = null) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const shopRes = await client.query(
        `UPDATE shops
         SET status = 'APPROVED',
             is_active = TRUE,
             rejection_reason = NULL,
             branch_id = COALESCE($2, branch_id),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1
         RETURNING *`,
        [shopId, branchId || null]
      );
      const shop = shopRes.rows[0];
      if (!shop) {
        throw new AppError('Shop request not found', 404);
      }

      await client.query(
        `UPDATE services
         SET is_active = TRUE
         WHERE id IN (SELECT service_id FROM shop_services WHERE shop_id = $1)`,
        [shopId]
      );

      if (shop.owner_id) {
        await client.query(
          `UPDATE users
           SET role = 'SHOP_OWNER', updated_at = CURRENT_TIMESTAMP
           WHERE id = $1 AND role != 'ADMIN'`,
          [shop.owner_id]
        );
      }

      await client.query('COMMIT');
      return shop;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async rejectShop(shopId, reason) {
    const res = await query(
      `UPDATE shops
       SET status = 'REJECTED', is_active = FALSE, rejection_reason = $2, updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING *`,
      [shopId, reason || 'Rejected by administrator']
    );
    if (!res.rows[0]) {
      throw new AppError('Shop request not found', 404);
    }
    return res.rows[0];
  },

  async toggleShopActive(shopId) {
    const res = await query(
      `UPDATE shops
       SET is_active = NOT is_active, updated_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND status = 'APPROVED'
       RETURNING *`,
      [shopId]
    );
    if (!res.rows[0]) {
      throw new AppError('Approved shop not found', 404);
    }
    return res.rows[0];
  },

  async assignShopBranch(shopId, branchId) {
    const res = await query(
      `UPDATE shops
       SET branch_id = $2, updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING *`,
      [shopId, branchId || null]
    );
    if (!res.rows[0]) {
      throw new AppError('Shop not found', 404);
    }
    return res.rows[0];
  },

  async getDeliveryPricing() {
    const res = await query(`SELECT value, updated_at FROM platform_settings WHERE key = 'delivery_pricing'`);
    return (
      res.rows[0]?.value || {
        per_km_rate: 1.5,
        base_fee: 0,
        min_fee: 1,
      }
    );
  },

  async updateDeliveryPricing({ per_km_rate, base_fee = 0, min_fee = 0 }, actorId) {
    const payload = {
      per_km_rate: Number(per_km_rate),
      base_fee: Number(base_fee),
      min_fee: Number(min_fee),
    };
    const res = await query(
      `INSERT INTO platform_settings (key, value, updated_by, updated_at)
       VALUES ('delivery_pricing', $1::jsonb, $2, CURRENT_TIMESTAMP)
       ON CONFLICT (key) DO UPDATE
       SET value = EXCLUDED.value, updated_by = EXCLUDED.updated_by, updated_at = CURRENT_TIMESTAMP
       RETURNING value`,
      [JSON.stringify(payload), actorId]
    );
    return res.rows[0].value;
  },
};
