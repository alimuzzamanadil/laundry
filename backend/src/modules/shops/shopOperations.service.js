import { pool, query } from '../../config/db.js';
import { AppError } from '../../shared/utils/AppError.js';
import { shopsRepository } from './shops.repository.js';
import { emitToUser } from '../../shared/utils/socket.js';

export const shopOperationsService = {
  async _requireApprovedShop(ownerId) {
    const shop = await shopsRepository.findByOwnerId(ownerId);
    if (!shop || shop.status !== 'APPROVED') {
      throw new AppError('Approved shop not found for this account.', 403);
    }
    return shop;
  },

  async _logScheduleAudit(client, shopId, actorId, action, details) {
    await client.query(
      `INSERT INTO shop_schedule_audit_logs (shop_id, actor_id, action, details)
       VALUES ($1, $2, $3, $4::jsonb)`,
      [shopId, actorId, action, JSON.stringify(details || {})]
    );
  },

  async _notifyBranchManager(client, shop, title, message, type, refType, refId) {
    if (!shop.branch_id) return null;
    const bRes = await client.query('SELECT manager_id FROM branches WHERE id = $1', [shop.branch_id]);
    const managerId = bRes.rows[0]?.manager_id;
    if (!managerId) return null;
    const nRes = await client.query(
      `INSERT INTO notifications (user_id, title, message, type, reference_type, reference_id)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [managerId, title, message, type, refType, refId]
    );
    return { managerId, notification: nRes.rows[0] };
  },

  // --- Weekly Operating Hours ---
  async getWeeklyHours(ownerId) {
    const shop = await this._requireApprovedShop(ownerId);
    const res = await query(
      `SELECT id, day_of_week, shift_index, is_enabled, open_time::text, close_time::text
       FROM shop_weekly_hours
       WHERE shop_id = $1
       ORDER BY day_of_week ASC, shift_index ASC`,
      [shop.id]
    );
    if (res.rows.length > 0) return res.rows;

    // Default 7-day schedule if none saved yet
    return Array.from({ length: 7 }, (_, day) => ({
      day_of_week: day,
      shift_index: 1,
      is_enabled: true,
      open_time: '08:00:00',
      close_time: '21:00:00',
    }));
  },

  async saveWeeklyHours(ownerId, shifts) {
    const shop = await this._requireApprovedShop(ownerId);
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('DELETE FROM shop_weekly_hours WHERE shop_id = $1', [shop.id]);

      for (const s of shifts) {
        await client.query(
          `INSERT INTO shop_weekly_hours (shop_id, day_of_week, shift_index, is_enabled, open_time, close_time)
           VALUES ($1, $2, $3, $4, $5::time, $6::time)`,
          [shop.id, s.day_of_week, s.shift_index, s.is_enabled, s.open_time, s.close_time]
        );
      }

      await this._logScheduleAudit(client, shop.id, ownerId, 'WEEKLY_HOURS_UPDATED', {
        shift_count: shifts.length,
      });
      await client.query('COMMIT');
      return this.getWeeklyHours(ownerId);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  // --- Availability Exceptions & Conflict Detection ---
  async listExceptions(ownerId) {
    const shop = await this._requireApprovedShop(ownerId);
    const res = await query(
      `SELECT * FROM shop_availability_exceptions
       WHERE shop_id = $1
       ORDER BY start_date DESC, created_at DESC`,
      [shop.id]
    );
    return res.rows;
  },

  async createException(ownerId, data) {
    const shop = await this._requireApprovedShop(ownerId);
    const {
      start_date,
      end_date,
      exception_type,
      custom_open_time = null,
      custom_close_time = null,
      reduced_max_orders = null,
      reason = null,
      acknowledge_conflicts = false,
    } = data;

    // Detect overlapping confirmed/active orders in date range
    const conflictsRes = await query(
      `SELECT id, status, pickup_date, delivery_date, total_amount
       FROM orders
       WHERE shop_id = $1
         AND status NOT IN ('DELIVERED', 'CANCELLED')
         AND (
           (delivery_date IS NOT NULL AND delivery_date::date BETWEEN $2::date AND $3::date)
           OR pickup_date::date BETWEEN $2::date AND $3::date
         )
       ORDER BY pickup_date ASC`,
      [shop.id, start_date, end_date]
    );
    const affectedOrders = conflictsRes.rows;

    if (
      affectedOrders.length > 0 &&
      ['CLOSED', 'NO_PROCESSING', 'REDUCED_CAPACITY'].includes(exception_type) &&
      !acknowledge_conflicts
    ) {
      return {
        conflict_detected: true,
        affected_orders: affectedOrders,
        message: `${affectedOrders.length} active order(s) overlap with ${start_date} to ${end_date}. Acknowledge conflicts to save anyway.`,
      };
    }

    const client = await pool.connect();
    let pushedNotif = null;
    try {
      await client.query('BEGIN');
      const ins = await client.query(
        `INSERT INTO shop_availability_exceptions (
           shop_id, start_date, end_date, exception_type,
           custom_open_time, custom_close_time, reduced_max_orders,
           reason, conflict_acknowledged, affected_order_ids
         )
         VALUES ($1, $2::date, $3::date, $4, $5::time, $6::time, $7, $8, $9, $10::jsonb)
         RETURNING *`,
        [
          shop.id,
          start_date,
          end_date,
          exception_type,
          custom_open_time || null,
          custom_close_time || null,
          reduced_max_orders ?? null,
          reason || null,
          Boolean(acknowledge_conflicts && affectedOrders.length > 0),
          JSON.stringify(affectedOrders.map((o) => o.id)),
        ]
      );

      await this._logScheduleAudit(client, shop.id, ownerId, 'AVAILABILITY_EXCEPTION_CREATED', {
        exception_type,
        start_date,
        end_date,
        affected_order_count: affectedOrders.length,
      });

      pushedNotif = await this._notifyBranchManager(
        client,
        shop,
        'Shop Schedule Exception Added',
        `${shop.name} added ${exception_type} from ${start_date} to ${end_date}${reason ? ` (${reason})` : ''}.`,
        'SHOP_SCHEDULE_CHANGE',
        'SHOP',
        shop.id
      );

      await client.query('COMMIT');
      if (pushedNotif?.notification) {
        emitToUser(pushedNotif.managerId, 'notification', pushedNotif.notification);
      }
      return { conflict_detected: false, data: ins.rows[0] };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async deleteException(ownerId, exceptionId) {
    const shop = await this._requireApprovedShop(ownerId);
    const res = await query(
      `DELETE FROM shop_availability_exceptions
       WHERE id = $1 AND shop_id = $2
       RETURNING id`,
      [exceptionId, shop.id]
    );
    if (!res.rows[0]) throw new AppError('Availability exception not found.', 404);
    return { deleted: true };
  },

  // --- Order Acceptance & Vacation Controls ---
  async updateAcceptance(ownerId, { accepting_orders, pause_until, vacation_start, vacation_end }) {
    const shop = await this._requireApprovedShop(ownerId);
    const client = await pool.connect();
    let pushedNotif = null;
    try {
      await client.query('BEGIN');
      const res = await client.query(
        `UPDATE shops
         SET accepting_orders = COALESCE($2, accepting_orders),
             pause_until = $3,
             vacation_start = $4::date,
             vacation_end = $5::date,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1
         RETURNING *`,
        [
          shop.id,
          accepting_orders ?? null,
          pause_until || null,
          vacation_start || null,
          vacation_end || null,
        ]
      );

      await this._logScheduleAudit(client, shop.id, ownerId, 'ACCEPTANCE_CONTROL_UPDATED', {
        accepting_orders,
        pause_until,
        vacation_start,
        vacation_end,
      });

      if (accepting_orders === false || pause_until || vacation_start) {
        pushedNotif = await this._notifyBranchManager(
          client,
          shop,
          'Shop Order Acceptance Updated',
          `${shop.name} updated order acceptance (${accepting_orders === false ? 'Paused' : 'Scheduled pause/vacation'}).`,
          'SHOP_SCHEDULE_CHANGE',
          'SHOP',
          shop.id
        );
      }

      await client.query('COMMIT');
      if (pushedNotif?.notification) {
        emitToUser(pushedNotif.managerId, 'notification', pushedNotif.notification);
      }
      return res.rows[0];
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  // --- Capacity Management ---
  async updateCapacity(ownerId, { max_daily_orders, max_daily_weight_kg, max_active_orders }) {
    const shop = await this._requireApprovedShop(ownerId);
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const res = await client.query(
        `UPDATE shops
         SET max_daily_orders = COALESCE($2, max_daily_orders),
             max_daily_weight_kg = COALESCE($3, max_daily_weight_kg),
             max_active_orders = COALESCE($4, max_active_orders),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1
         RETURNING id, max_daily_orders, max_daily_weight_kg, max_active_orders`,
        [shop.id, max_daily_orders ?? null, max_daily_weight_kg ?? null, max_active_orders ?? null]
      );
      await this._logScheduleAudit(client, shop.id, ownerId, 'CAPACITY_UPDATED', {
        max_daily_orders,
        max_daily_weight_kg,
        max_active_orders,
      });
      await client.query('COMMIT');
      return res.rows[0];
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async getCapacityStatus(ownerId) {
    const shop = await this._requireApprovedShop(ownerId);
    const [activeRes, todayRes, weightRes] = await Promise.all([
      query(
        `SELECT COUNT(*)::int AS cnt FROM orders WHERE shop_id = $1 AND status NOT IN ('DELIVERED', 'CANCELLED')`,
        [shop.id]
      ),
      query(
        `SELECT COUNT(*)::int AS cnt
         FROM orders
         WHERE shop_id = $1
           AND status != 'CANCELLED'
           AND (created_at AT TIME ZONE 'Asia/Dhaka')::date = (NOW() AT TIME ZONE 'Asia/Dhaka')::date`,
        [shop.id]
      ),
      query(
        `SELECT COALESCE(SUM(oi.quantity), 0)::float8 AS total_kg
         FROM order_items oi
         JOIN orders o ON oi.order_id = o.id
         JOIN services s ON oi.service_id = s.id
         WHERE o.shop_id = $1
           AND o.status NOT IN ('DELIVERED', 'CANCELLED')
           AND s.unit_type = 'KG'`,
        [shop.id]
      ),
    ]);

    return {
      max_daily_orders: shop.max_daily_orders ?? 25,
      max_daily_weight_kg: Number(shop.max_daily_weight_kg ?? 200),
      max_active_orders: shop.max_active_orders ?? 50,
      active_orders_count: activeRes.rows[0]?.cnt || 0,
      today_orders_count: todayRes.rows[0]?.cnt || 0,
      active_weight_kg: weightRes.rows[0]?.total_kg || 0,
    };
  },

  // --- Business Analytics (Real DB Data in Asia/Dhaka) ---
  async getAnalytics(ownerId) {
    const shop = await this._requireApprovedShop(ownerId);
    const res = await query(
      `SELECT
         COUNT(*)::int AS total_orders,
         COUNT(*) FILTER (WHERE status NOT IN ('DELIVERED', 'CANCELLED'))::int AS active_orders,
         COUNT(*) FILTER (WHERE status = 'DELIVERED')::int AS completed_orders,
         COUNT(*) FILTER (WHERE status = 'CANCELLED')::int AS cancelled_orders,
         COUNT(*) FILTER (WHERE issue_reported IS NOT NULL AND issue_reported != '')::int AS issue_orders,
         COALESCE(SUM(total_amount) FILTER (WHERE status != 'CANCELLED'), 0)::float8 AS total_revenue,
         COALESCE(SUM(total_amount) FILTER (
           WHERE status != 'CANCELLED'
             AND (created_at AT TIME ZONE 'Asia/Dhaka')::date = (NOW() AT TIME ZONE 'Asia/Dhaka')::date
         ), 0)::float8 AS daily_revenue,
         COALESCE(SUM(total_amount) FILTER (
           WHERE status != 'CANCELLED'
             AND (created_at AT TIME ZONE 'Asia/Dhaka') >= (NOW() AT TIME ZONE 'Asia/Dhaka') - INTERVAL '7 days'
         ), 0)::float8 AS weekly_revenue,
         COALESCE(SUM(total_amount) FILTER (
           WHERE status != 'CANCELLED'
             AND (created_at AT TIME ZONE 'Asia/Dhaka') >= (NOW() AT TIME ZONE 'Asia/Dhaka') - INTERVAL '30 days'
         ), 0)::float8 AS monthly_revenue,
         COALESCE(AVG(total_amount) FILTER (WHERE status != 'CANCELLED'), 0)::float8 AS average_order_value,
         COALESCE(
           AVG(EXTRACT(EPOCH FROM (delivery_date - created_at)) / 3600.0)
             FILTER (WHERE status = 'DELIVERED' AND delivery_date IS NOT NULL),
           0
         )::float8 AS avg_processing_hours,
         COUNT(*) FILTER (
           WHERE status = 'DELIVERED' AND delivery_date IS NOT NULL AND updated_at <= delivery_date
         )::int AS on_time_count
       FROM orders
       WHERE shop_id = $1`,
      [shop.id]
    );

    const row = res.rows[0];
    const total = row.total_orders || 0;
    const completed = row.completed_orders || 0;

    return {
      ...row,
      on_time_completion_rate: completed > 0 ? Math.round((row.on_time_count / completed) * 100) : 100,
      cancellation_rate: total > 0 ? Math.round((row.cancelled_orders / total) * 100) : 0,
      issue_rate: total > 0 ? Math.round((row.issue_orders / total) * 100) : 0,
    };
  },

  // --- Order Notes & Issue Reporting ---
  async updateOrderNotesOrIssue(ownerId, orderId, { shop_notes, issue_reported }) {
    const shop = await this._requireApprovedShop(ownerId);
    const client = await pool.connect();
    let pushedNotif = null;
    try {
      await client.query('BEGIN');
      const res = await client.query(
        `UPDATE orders
         SET shop_notes = COALESCE($3, shop_notes),
             issue_reported = COALESCE($4, issue_reported),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1 AND shop_id = $2
         RETURNING *`,
        [orderId, shop.id, shop_notes ?? null, issue_reported ?? null]
      );
      if (!res.rows[0]) throw new AppError('Order not found for your shop.', 404);

      if (issue_reported && issue_reported.trim()) {
        pushedNotif = await this._notifyBranchManager(
          client,
          shop,
          'Shop Reported Order Issue',
          `${shop.name} reported an issue on Order #${orderId.slice(0, 8)}: ${issue_reported.trim()}`,
          'SHOP_ISSUE',
          'ORDER',
          orderId
        );
      }

      await client.query('COMMIT');
      if (pushedNotif?.notification) {
        emitToUser(pushedNotif.managerId, 'notification', pushedNotif.notification);
      }
      return res.rows[0];
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },
};
