import { pool, query } from '../../config/db.js';
import { emitToUser } from '../../shared/utils/socket.js';

export const ordersRepository = {
  async createWithItems({
    userId,
    shopId,
    branchId,
    branchManagerId = null,
    pickupAddressId = null,
    pickupAddress,
    deliveryAddress,
    pickupLat,
    pickupLng,
    deliveryLat,
    deliveryLng,
    pickupDate,
    deliveryDate = null,
    distanceKm = null,
    deliveryFee = 0,
    notes,
    items,
    totalAmount,
  }) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const orderRes = await client.query(
        `INSERT INTO orders (
           user_id, shop_id, branch_id, status, total_amount,
           pickup_address_id, pickup_address, delivery_address,
           pickup_lat, pickup_lng, delivery_lat, delivery_lng,
           pickup_date, delivery_date, distance_km, delivery_fee, notes
         )
         VALUES ($1, $2, $3, 'PENDING_PICKUP', $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
         RETURNING *`,
        [
          userId,
          shopId,
          branchId,
          totalAmount,
          pickupAddressId,
          pickupAddress,
          deliveryAddress,
          pickupLat,
          pickupLng,
          deliveryLat ?? pickupLat,
          deliveryLng ?? pickupLng,
          pickupDate,
          deliveryDate,
          distanceKm,
          deliveryFee,
          notes || null,
        ]
      );
      const order = orderRes.rows[0];

      for (const item of items) {
        await client.query(
          `INSERT INTO order_items (order_id, service_id, quantity, unit_price, subtotal)
           VALUES ($1, $2, $3, $4, $5)`,
          [order.id, item.service_id, item.quantity, item.unit_price, item.subtotal]
        );
      }

      await client.query(
        `INSERT INTO order_status_history (order_id, status, notes, changed_by)
         VALUES ($1, 'PENDING_PICKUP', 'Order placed and routed to branch', $2)`,
        [order.id, userId]
      );

      await client.query(
        `INSERT INTO payments (order_id, branch_id, expected_amount, collected_amount, payment_method, payment_status)
         VALUES ($1, $2, $3, 0.00, 'CASH', 'UNPAID')`,
        [order.id, branchId, totalAmount]
      );

      let managerNotif = null;
      if (branchManagerId) {
        const nRes = await client.query(
          `INSERT INTO notifications (user_id, title, message, type, reference_type, reference_id)
           VALUES ($1, $2, $3, 'NEW_ORDER', 'ORDER', $4)
           RETURNING *`,
          [
            branchManagerId,
            'New Pickup Order Assigned',
            `Order #${order.id.slice(0, 8)} requires pickup assignment.`,
            order.id,
          ]
        );
        managerNotif = nRes.rows[0];
      }

      await client.query('COMMIT');
      if (managerNotif) {
        emitToUser(branchManagerId, 'notification', managerNotif);
      }
      return order;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async findByUserId(userId) {
    const res = await query(
      `SELECT o.*,
              b.name AS branch_name,
              sh.name AS shop_name,
              p.payment_status,
              p.collected_amount,
              COUNT(oi.id) AS item_count
       FROM orders o
       LEFT JOIN branches b ON o.branch_id = b.id
       LEFT JOIN shops sh ON o.shop_id = sh.id
       LEFT JOIN payments p ON p.order_id = o.id
       LEFT JOIN order_items oi ON o.id = oi.order_id
       WHERE o.user_id = $1
       GROUP BY o.id, b.name, sh.name, p.payment_status, p.collected_amount
       ORDER BY o.created_at DESC`,
      [userId]
    );
    return res.rows;
  },

  async findById(orderId) {
    const orderRes = await query(
      `SELECT o.*,
              u.name AS customer_name,
              u.email AS customer_email,
              u.phone AS customer_phone,
              b.name AS branch_name,
              b.address AS branch_address,
              b.phone AS branch_phone,
              sh.name AS shop_name,
              sh.location AS shop_location,
              p.payment_status,
              p.expected_amount,
              p.collected_amount
       FROM orders o
       JOIN users u ON o.user_id = u.id
       LEFT JOIN branches b ON o.branch_id = b.id
       LEFT JOIN shops sh ON o.shop_id = sh.id
       LEFT JOIN payments p ON p.order_id = o.id
       WHERE o.id = $1`,
      [orderId]
    );
    if (!orderRes.rows[0]) return null;

    const itemsRes = await query(
      `SELECT oi.*, s.name AS service_name, s.unit_type
       FROM order_items oi
       JOIN services s ON oi.service_id = s.id
       WHERE oi.order_id = $1`,
      [orderId]
    );

    const historyRes = await query(
      `SELECT h.*, u.name AS changed_by_name
       FROM order_status_history h
       LEFT JOIN users u ON h.changed_by = u.id
       WHERE h.order_id = $1
       ORDER BY h.created_at ASC`,
      [orderId]
    );

    const reviewRes = await query(
      `SELECT id, rating, comment, created_at FROM shop_reviews WHERE order_id = $1`,
      [orderId]
    );

    const damageRes = await query(
      `SELECT dr.*, u.name AS responded_by_name
       FROM damage_reports dr
       LEFT JOIN users u ON dr.responded_by = u.id
       WHERE dr.order_id = $1`,
      [orderId]
    );

    return {
      ...orderRes.rows[0],
      items: itemsRes.rows,
      timeline: historyRes.rows,
      review: reviewRes.rows[0] || null,
      damage_report: damageRes.rows[0] || null,
    };
  },

  async updateStatus(orderId, status, notes, changedBy) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const res = await client.query(
        `UPDATE orders
         SET status = $1, updated_at = CURRENT_TIMESTAMP
         WHERE id = $2
         RETURNING *`,
        [status, orderId]
      );

      await client.query(
        `INSERT INTO order_status_history (order_id, status, notes, changed_by)
         VALUES ($1, $2, $3, $4)`,
        [orderId, status, notes || `Status updated to ${status}`, changedBy]
      );

      await client.query('COMMIT');
      return res.rows[0];
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },
};
