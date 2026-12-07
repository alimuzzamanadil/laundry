import { pool, query } from '../../config/db.js';
import { AppError } from '../../shared/utils/AppError.js';
import { ORDER_STATUS } from '../../shared/constants/orderStatus.js';
import { shopsRepository } from '../shops/shops.repository.js';
import { emitToUser } from '../../shared/utils/socket.js';

export const shopProcessingService = {
  async getOrdersAtBranch(branchId) {
    const params = [];
    let branchFilter = '';
    if (branchId) {
      params.push(branchId);
      branchFilter = 'AND o.branch_id = $1';
    }
    const res = await query(
      `SELECT o.id, o.status, o.total_amount, o.shop_id, o.branch_id, o.created_at,
              sh.name AS shop_name, sh.location AS shop_location,
              u.name AS customer_name
       FROM orders o
       JOIN shops sh ON o.shop_id = sh.id
       JOIN users u ON o.user_id = u.id
       WHERE o.status = 'RECEIVED_AT_BRANCH' ${branchFilter}
       ORDER BY sh.name ASC, o.created_at ASC`,
      params
    );
    return res.rows;
  },

  async getBranchShopMonitor(branchId) {
    const params = [];
    let branchFilter = '';
    if (branchId) {
      params.push(branchId);
      branchFilter = 'AND o.branch_id = $1';
    }
    const res = await query(
      `SELECT o.id, o.status, o.total_amount, o.shop_id, o.updated_at,
              sh.name AS shop_name, sh.phone AS shop_phone,
              u.name AS customer_name
       FROM orders o
       JOIN shops sh ON o.shop_id = sh.id
       JOIN users u ON o.user_id = u.id
       WHERE o.status IN ('SENT_TO_SHOP', 'SHOP_ACCEPTED', 'PROCESSING', 'READY_FOR_COLLECTION') ${branchFilter}
       ORDER BY o.updated_at DESC`,
      params
    );
    return res.rows;
  },

  async handoverOrdersToShops({ branchId, orderIds, staffId = null, actor }) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const ordersRes = await client.query(
        `SELECT o.id, o.branch_id, o.shop_id, o.status, sh.owner_id, sh.name AS shop_name
         FROM orders o
         JOIN shops sh ON o.shop_id = sh.id
         WHERE o.id = ANY($1::uuid[])`,
        [orderIds]
      );
      if (ordersRes.rows.length !== orderIds.length) {
        throw new AppError('One or more orders not found.', 404);
      }

      const notifiedOwners = new Set();
      for (const ord of ordersRes.rows) {
        if (branchId && ord.branch_id !== branchId) {
          throw new AppError('Cannot hand over orders belonging to another branch.', 403);
        }
        if (ord.status !== ORDER_STATUS.RECEIVED_AT_BRANCH) {
          throw new AppError(`Order #${ord.id.slice(0, 8)} must be RECEIVED_AT_BRANCH before shop handover.`, 400);
        }

        await client.query(
          `INSERT INTO shop_handovers (branch_id, shop_id, order_id, handed_over_by, staff_id, status)
           VALUES ($1, $2, $3, $4, $5, 'SENT')`,
          [ord.branch_id, ord.shop_id, ord.id, actor.id, staffId]
        );
        await client.query(
          `UPDATE orders SET status = 'SENT_TO_SHOP', updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
          [ord.id]
        );
        await client.query(
          `INSERT INTO order_status_history (order_id, status, notes, changed_by)
           VALUES ($1, 'SENT_TO_SHOP', $2, $3)`,
          [ord.id, `Handed over to ${ord.shop_name}`, actor.id]
        );

        if (ord.owner_id && !notifiedOwners.has(ord.owner_id)) {
          notifiedOwners.add(ord.owner_id);
          await client.query(
            `INSERT INTO notifications (user_id, title, message, type, reference_type, reference_id)
             VALUES ($1, 'Incoming Shop Orders', $2, 'SHOP_HANDOVER', 'ORDER', $3)`,
            [ord.owner_id, `New laundry order(s) handed over to ${ord.shop_name}.`, ord.id]
          );
        }
      }

      await client.query('COMMIT');
      return { handedOverCount: orderIds.length };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async respondToHandover(ownerId, orderId, { action, reason }) {
    const shop = await shopsRepository.findByOwnerId(ownerId);
    if (!shop || shop.status !== 'APPROVED') {
      throw new AppError('Approved shop not found for this account.', 403);
    }
    if (action === 'REJECT' && (!reason || !reason.trim())) {
      throw new AppError('A reason is required when rejecting an order.', 400);
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const ordRes = await client.query(
        `SELECT o.id, o.status, o.branch_id, b.manager_id
         FROM orders o
         LEFT JOIN branches b ON o.branch_id = b.id
         WHERE o.id = $1 AND o.shop_id = $2`,
        [orderId, shop.id]
      );
      const ord = ordRes.rows[0];
      if (!ord) throw new AppError('Order not found for your shop.', 404);
      if (ord.status !== ORDER_STATUS.SENT_TO_SHOP) {
        throw new AppError('Only SENT_TO_SHOP orders can be accepted or rejected.', 400);
      }

      const handoverStatus = action === 'ACCEPT' ? 'ACCEPTED' : 'REJECTED';
      const nextOrderStatus = action === 'ACCEPT' ? ORDER_STATUS.SHOP_ACCEPTED : ORDER_STATUS.RECEIVED_AT_BRANCH;

      await client.query(
        `UPDATE shop_handovers
         SET status = $2, rejection_reason = $3, responded_at = CURRENT_TIMESTAMP
         WHERE order_id = $1 AND shop_id = $4 AND status = 'SENT'`,
        [orderId, handoverStatus, action === 'REJECT' ? reason.trim() : null, shop.id]
      );

      await client.query(
        `UPDATE orders SET status = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
        [orderId, nextOrderStatus]
      );
      await client.query(
        `INSERT INTO order_status_history (order_id, status, notes, changed_by)
         VALUES ($1, $2, $3, $4)`,
        [
          orderId,
          nextOrderStatus,
          action === 'ACCEPT' ? `Accepted by ${shop.name}` : `Rejected by ${shop.name}: ${reason.trim()}`,
          ownerId,
        ]
      );

      if (action === 'REJECT' && ord.manager_id) {
        await client.query(
          `INSERT INTO notifications (user_id, title, message, type, reference_type, reference_id)
           VALUES ($1, 'Shop Rejected Order', $2, 'SHOP_REJECTED', 'ORDER', $3)`,
          [ord.manager_id, `${shop.name} rejected Order #${orderId.slice(0, 8)}: ${reason.trim()}`, orderId]
        );
      }

      await client.query('COMMIT');
      return { id: orderId, status: nextOrderStatus };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async updateProcessingProgress(ownerId, orderId, { status, notes }) {
    const shop = await shopsRepository.findByOwnerId(ownerId);
    if (!shop || shop.status !== 'APPROVED') {
      throw new AppError('Approved shop not found for this account.', 403);
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const ordRes = await client.query(
        `SELECT o.id, o.status, o.branch_id, b.manager_id
         FROM orders o
         LEFT JOIN branches b ON o.branch_id = b.id
         WHERE o.id = $1 AND o.shop_id = $2`,
        [orderId, shop.id]
      );
      const ord = ordRes.rows[0];
      if (!ord) throw new AppError('Order not found for your shop.', 404);

      if (status === ORDER_STATUS.PROCESSING && ord.status !== ORDER_STATUS.SHOP_ACCEPTED) {
        throw new AppError('Order must be SHOP_ACCEPTED before starting PROCESSING.', 400);
      }
      if (
        status === ORDER_STATUS.READY_FOR_COLLECTION &&
        ![ORDER_STATUS.SHOP_ACCEPTED, ORDER_STATUS.PROCESSING].includes(ord.status)
      ) {
        throw new AppError('Order must be accepted or processing before marking READY_FOR_COLLECTION.', 400);
      }

      await client.query(
        `UPDATE orders SET status = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
        [orderId, status]
      );
      await client.query(
        `INSERT INTO order_status_history (order_id, status, notes, changed_by)
         VALUES ($1, $2, $3, $4)`,
        [orderId, status, notes || `Updated by ${shop.name} to ${status}`, ownerId]
      );

      let createdNotif = null;
      if (status === ORDER_STATUS.READY_FOR_COLLECTION && ord.manager_id) {
        const notifRes = await client.query(
          `INSERT INTO notifications (user_id, title, message, type, reference_type, reference_id)
           VALUES ($1, 'Order Ready for Collection', $2, 'READY_FOR_COLLECTION', 'ORDER', $3)
           RETURNING *`,
          [ord.manager_id, `Order #${orderId.slice(0, 8)} is completed at ${shop.name} and ready for collection.`, orderId]
        );
        createdNotif = notifRes.rows[0];
      }

      await client.query('COMMIT');
      if (createdNotif) {
        emitToUser(ord.manager_id, 'notification', createdNotif);
      }
      return { id: orderId, status };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },
};
