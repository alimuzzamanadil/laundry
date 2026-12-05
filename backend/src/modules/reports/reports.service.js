import { query } from '../../config/db.js';
import { shopsRepository } from '../shops/shops.repository.js';
import { AppError } from '../../shared/utils/AppError.js';

export const reportsService = {
  async getPlatformOverview() {
    const [branchesRes, usersRes, shopsRes, ordersRes, cashRes, branchPerfRes] = await Promise.all([
      query(`SELECT COUNT(*)::int AS total_branches, COUNT(*) FILTER (WHERE status = 'ACTIVE')::int AS active_branches FROM branches`),
      query(`SELECT role, COUNT(*)::int AS count FROM users GROUP BY role`),
      query(`SELECT status, COUNT(*)::int AS count FROM shops GROUP BY status`),
      query(`SELECT COUNT(*)::int AS total_orders, COALESCE(SUM(total_amount) FILTER (WHERE status != 'CANCELLED'), 0)::float8 AS total_revenue FROM orders`),
      query(`SELECT status, COALESCE(SUM(amount), 0)::float8 AS total FROM cash_handovers GROUP BY status`),
      query(`
        SELECT b.id, b.name, b.status,
               COUNT(o.id)::int AS order_count,
               COALESCE(SUM(o.total_amount) FILTER (WHERE o.status != 'CANCELLED'), 0)::float8 AS revenue
        FROM branches b
        LEFT JOIN orders o ON o.branch_id = b.id
        GROUP BY b.id, b.name, b.status
        ORDER BY order_count DESC
      `),
    ]);

    return {
      branches: branchesRes.rows[0],
      usersByRole: usersRes.rows,
      shopsByStatus: shopsRes.rows,
      orders: ordersRes.rows[0],
      cashHandovers: cashRes.rows,
      branchPerformance: branchPerfRes.rows,
    };
  },

  async getBranchReport(branchId) {
    const params = branchId ? [branchId] : [];
    const whereBranch = branchId ? 'WHERE branch_id = $1' : '';
    const [ordersRes, staffRes, cashRes] = await Promise.all([
      query(`SELECT status, COUNT(*)::int AS count FROM orders ${whereBranch} GROUP BY status`, params),
      query(`SELECT COUNT(*)::int AS active_staff FROM users WHERE role = 'STAFF' AND is_active = TRUE ${branchId ? 'AND branch_id = $1' : ''}`, params),
      query(`SELECT status, COALESCE(SUM(amount), 0)::float8 AS total FROM cash_handovers ${whereBranch} GROUP BY status`, params),
    ]);

    return {
      ordersByStatus: ordersRes.rows,
      activeStaff: staffRes.rows[0]?.active_staff || 0,
      cashByStatus: cashRes.rows,
    };
  },

  async getShopReport(ownerId) {
    const shop = await shopsRepository.findByOwnerId(ownerId);
    if (!shop) throw new AppError('Shop not found for this account.', 404);

    const res = await query(
      `SELECT status, COUNT(*)::int AS count, COALESCE(SUM(total_amount), 0)::float8 AS amount
       FROM orders
       WHERE shop_id = $1
       GROUP BY status`,
      [shop.id]
    );

    return {
      shopId: shop.id,
      shopName: shop.name,
      ordersByStatus: res.rows,
    };
  },
};
