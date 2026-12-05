import { pool, query } from '../../config/db.js';
import { deliveryRepository } from './delivery.repository.js';
import { ordersRepository } from '../orders/orders.repository.js';
import { AppError } from '../../shared/utils/AppError.js';
import { ORDER_STATUS, PAYMENT_STATUS, USER_ROLES } from '../../shared/constants/orderStatus.js';

export const deliveryService = {
  // Legacy single-order assignment (preserved)
  async assignStaff(data) {
    return deliveryRepository.assign({
      orderId: data.order_id,
      staffId: data.staff_id,
      taskType: data.task_type,
      notes: data.notes,
    });
  },

  async getStaffTasks(staffId) {
    return deliveryRepository.findByStaffId(staffId);
  },

  async updateTaskStatus(assignmentId, user, status, notes) {
    const existing = await deliveryRepository.findById(assignmentId);
    if (!existing) throw new AppError('Assignment not found', 404);

    if (user.role === USER_ROLES.STAFF && existing.staff_id !== user.id) {
      throw new AppError('Forbidden: You can only update your own delivery assignments.', 403);
    }

    const updated = await deliveryRepository.updateStatus(assignmentId, status, notes);
    if (updated.status === 'COMPLETED') {
      const newOrderStatus = updated.task_type === 'PICKUP' ? ORDER_STATUS.PICKED_UP : ORDER_STATUS.DELIVERED;
      await ordersRepository.updateStatus(
        updated.order_id,
        newOrderStatus,
        `Completed by staff (${updated.task_type})`,
        user.id
      );
    }
    return updated;
  },

  // Multi-branch customer delivery workflow
  async getReadyForDelivery(branchId) {
    const params = [];
    let branchFilter = '';
    if (branchId) {
      params.push(branchId);
      branchFilter = 'AND o.branch_id = $1';
    }
    const res = await query(
      `SELECT o.id, o.status, o.total_amount, o.delivery_address, o.delivery_lat, o.delivery_lng,
              o.branch_id, o.updated_at,
              u.name AS customer_name, u.phone AS customer_phone,
              sh.name AS shop_name
       FROM orders o
       JOIN users u ON o.user_id = u.id
       LEFT JOIN shops sh ON o.shop_id = sh.id
       WHERE o.status = 'READY_FOR_DELIVERY' ${branchFilter}
       ORDER BY o.updated_at ASC`,
      params
    );
    return res.rows;
  },

  async getBranchDeliveryAssignments(branchId) {
    const params = [];
    let branchFilter = '';
    if (branchId) {
      params.push(branchId);
      branchFilter = 'AND la.branch_id = $1';
    }
    const res = await query(
      `SELECT la.*,
              u.name AS staff_name, u.phone AS staff_phone,
              COALESCE(
                json_agg(
                  json_build_object(
                    'item_id', lai.id,
                    'order_id', o.id,
                    'item_status', lai.status,
                    'failure_reason', lai.failure_reason,
                    'order_status', o.status,
                    'total_amount', o.total_amount,
                    'delivery_address', o.delivery_address,
                    'customer_name', cu.name,
                    'customer_phone', cu.phone
                  )
                ) FILTER (WHERE lai.id IS NOT NULL),
                '[]'::json
              ) AS items
       FROM logistics_assignments la
       JOIN users u ON la.staff_id = u.id
       LEFT JOIN logistics_assignment_items lai ON la.id = lai.assignment_id
       LEFT JOIN orders o ON lai.order_id = o.id
       LEFT JOIN users cu ON o.user_id = cu.id
       WHERE la.assignment_type = 'CUSTOMER_DELIVERY' ${branchFilter}
       GROUP BY la.id, u.name, u.phone
       ORDER BY la.assigned_at DESC`,
      params
    );
    return res.rows;
  },

  async createCustomerDeliveryAssignment({ branchId, staffId, orderIds, notes, actor }) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const staffRes = await client.query(
        `SELECT id, name, branch_id, is_active FROM users WHERE id = $1 AND role = 'STAFF'`,
        [staffId]
      );
      const staff = staffRes.rows[0];
      if (!staff || staff.is_active === false) {
        throw new AppError('Selected delivery staff not found or inactive.', 400);
      }
      const effectiveBranchId = branchId || staff.branch_id;
      if (!effectiveBranchId || staff.branch_id !== effectiveBranchId) {
        throw new AppError('Delivery staff does not belong to this branch.', 403);
      }

      const ordersRes = await client.query(
        `SELECT id, branch_id, user_id, status FROM orders WHERE id = ANY($1::uuid[])`,
        [orderIds]
      );
      if (ordersRes.rows.length !== orderIds.length) {
        throw new AppError('One or more orders not found.', 404);
      }

      for (const ord of ordersRes.rows) {
        if (ord.branch_id !== effectiveBranchId) {
          throw new AppError('Cannot assign orders belonging to another branch.', 403);
        }
        if (ord.status !== ORDER_STATUS.READY_FOR_DELIVERY) {
          throw new AppError(`Order #${ord.id.slice(0, 8)} is not READY_FOR_DELIVERY.`, 400);
        }
      }

      const assignRes = await client.query(
        `INSERT INTO logistics_assignments (branch_id, staff_id, assigned_by, assignment_type, status, notes)
         VALUES ($1, $2, $3, 'CUSTOMER_DELIVERY', 'ASSIGNED', $4)
         RETURNING *`,
        [effectiveBranchId, staffId, actor.id, notes || null]
      );
      const assignment = assignRes.rows[0];

      for (const ord of ordersRes.rows) {
        await client.query(
          `INSERT INTO logistics_assignment_items (assignment_id, order_id, status)
           VALUES ($1, $2, 'PENDING')`,
          [assignment.id, ord.id]
        );
        await client.query(
          `UPDATE orders SET status = 'DELIVERY_ASSIGNED', updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
          [ord.id]
        );
        await client.query(
          `INSERT INTO order_status_history (order_id, status, notes, changed_by)
           VALUES ($1, 'DELIVERY_ASSIGNED', $2, $3)`,
          [ord.id, `Assigned to ${staff.name} for customer delivery`, actor.id]
        );
      }

      await client.query(
        `INSERT INTO notifications (user_id, title, message, type, reference_type, reference_id)
         VALUES ($1, 'New Customer Delivery Assignment', $2, 'DELIVERY_ASSIGNMENT', 'ASSIGNMENT', $3)`,
        [staffId, `You have been assigned ${orderIds.length} customer delivery order(s).`, assignment.id]
      );

      await client.query('COMMIT');
      return assignment;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async getStaffCustomerDeliveries(staffId) {
    const res = await query(
      `SELECT la.*,
              COALESCE(
                json_agg(
                  json_build_object(
                    'item_id', lai.id,
                    'order_id', o.id,
                    'item_status', lai.status,
                    'failure_reason', lai.failure_reason,
                    'order_status', o.status,
                    'total_amount', o.total_amount,
                    'delivery_address', o.delivery_address,
                    'customer_name', cu.name,
                    'customer_phone', cu.phone
                  )
                ) FILTER (WHERE lai.id IS NOT NULL),
                '[]'::json
              ) AS items
       FROM logistics_assignments la
       LEFT JOIN logistics_assignment_items lai ON la.id = lai.assignment_id
       LEFT JOIN orders o ON lai.order_id = o.id
       LEFT JOIN users cu ON o.user_id = cu.id
       WHERE la.staff_id = $1 AND la.assignment_type = 'CUSTOMER_DELIVERY'
       GROUP BY la.id
       ORDER BY la.assigned_at DESC`,
      [staffId]
    );
    return res.rows;
  },

  async dispatchDeliveryItem(itemId, staffUser) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const itemRes = await client.query(
        `SELECT lai.*, la.staff_id, o.user_id AS customer_id
         FROM logistics_assignment_items lai
         JOIN logistics_assignments la ON lai.assignment_id = la.id
         JOIN orders o ON lai.order_id = o.id
         WHERE lai.id = $1 AND la.assignment_type = 'CUSTOMER_DELIVERY'`,
        [itemId]
      );
      const item = itemRes.rows[0];
      if (!item) throw new AppError('Delivery item not found.', 404);
      if (item.staff_id !== staffUser.id) {
        throw new AppError('Forbidden: Not your delivery assignment.', 403);
      }

      await client.query(
        `UPDATE logistics_assignments SET status = 'IN_PROGRESS' WHERE id = $1 AND status = 'ASSIGNED'`,
        [item.assignment_id]
      );
      await client.query(
        `UPDATE orders SET status = 'OUT_FOR_DELIVERY', updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
        [item.order_id]
      );
      await client.query(
        `INSERT INTO order_status_history (order_id, status, notes, changed_by)
         VALUES ($1, 'OUT_FOR_DELIVERY', $2, $3)`,
        [item.order_id, `Dispatched for delivery by ${staffUser.name}`, staffUser.id]
      );
      await client.query(
        `INSERT INTO notifications (user_id, title, message, type, reference_type, reference_id)
         VALUES ($1, 'Laundry Out for Delivery', $2, 'OUT_FOR_DELIVERY', 'ORDER', $3)`,
        [item.customer_id, `Your order #${item.order_id.slice(0, 8)} is out for delivery.`, item.order_id]
      );

      await client.query('COMMIT');
      return { order_id: item.order_id, status: ORDER_STATUS.OUT_FOR_DELIVERY };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async completeDeliveryItem(itemId, staffUser, { collected_amount, notes }) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const itemRes = await client.query(
        `SELECT lai.*, la.staff_id, la.branch_id, o.user_id AS customer_id, o.total_amount, b.manager_id
         FROM logistics_assignment_items lai
         JOIN logistics_assignments la ON lai.assignment_id = la.id
         JOIN orders o ON lai.order_id = o.id
         JOIN branches b ON la.branch_id = b.id
         WHERE lai.id = $1 AND la.assignment_type = 'CUSTOMER_DELIVERY'`,
        [itemId]
      );
      const item = itemRes.rows[0];
      if (!item) throw new AppError('Delivery item not found.', 404);
      if (item.staff_id !== staffUser.id) {
        throw new AppError('Forbidden: Not your delivery assignment.', 403);
      }

      const expected = Number(item.total_amount || 0);
      const collected = Number(collected_amount);
      const paymentStatus =
        collected >= expected
          ? PAYMENT_STATUS.PAID
          : collected > 0
            ? PAYMENT_STATUS.PARTIALLY_PAID
            : PAYMENT_STATUS.UNPAID;

      await client.query(
        `UPDATE logistics_assignment_items SET status = 'DELIVERED', updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
        [itemId]
      );

      await client.query(
        `UPDATE orders SET status = 'DELIVERED', delivery_date = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
        [item.order_id]
      );
      await client.query(
        `INSERT INTO order_status_history (order_id, status, notes, changed_by)
         VALUES ($1, 'DELIVERED', $2, $3)`,
        [item.order_id, notes || `Delivered by ${staffUser.name}. Cash collected: $${collected.toFixed(2)}`, staffUser.id]
      );

      const payRes = await client.query(
        `INSERT INTO payments (order_id, branch_id, expected_amount, collected_amount, payment_method, payment_status, collected_by, collected_at)
         VALUES ($1, $2, $3, $4, 'CASH', $5, $6, CURRENT_TIMESTAMP)
         ON CONFLICT (order_id) DO UPDATE
         SET collected_amount = EXCLUDED.collected_amount,
             payment_status = EXCLUDED.payment_status,
             collected_by = EXCLUDED.collected_by,
             collected_at = CURRENT_TIMESTAMP,
             updated_at = CURRENT_TIMESTAMP
         RETURNING *`,
        [item.order_id, item.branch_id, expected, collected, paymentStatus, staffUser.id]
      );
      const payment = payRes.rows[0];

      // Create separate PENDING_VERIFICATION cash handover for Branch Manager reconciliation
      await client.query(
        `INSERT INTO cash_handovers (branch_id, staff_id, payment_id, order_id, amount, status, notes)
         VALUES ($1, $2, $3, $4, $5, 'PENDING_VERIFICATION', $6)`,
        [item.branch_id, staffUser.id, payment.id, item.order_id, collected, notes || null]
      );

      const pendingRes = await client.query(
        `SELECT COUNT(*)::int AS cnt FROM logistics_assignment_items WHERE assignment_id = $1 AND status = 'PENDING'`,
        [item.assignment_id]
      );
      if (pendingRes.rows[0].cnt === 0) {
        await client.query(
          `UPDATE logistics_assignments SET status = 'COMPLETED', completed_at = CURRENT_TIMESTAMP WHERE id = $1`,
          [item.assignment_id]
        );
      }

      await client.query(
        `INSERT INTO notifications (user_id, title, message, type, reference_type, reference_id)
         VALUES ($1, 'Order Delivered', $2, 'ORDER_DELIVERED', 'ORDER', $3)`,
        [item.customer_id, `Order #${item.order_id.slice(0, 8)} has been delivered. Cash collected: $${collected.toFixed(2)}.`, item.order_id]
      );

      if (item.manager_id) {
        await client.query(
          `INSERT INTO notifications (user_id, title, message, type, reference_type, reference_id)
           VALUES ($1, 'Cash Handover Pending Verification', $2, 'CASH_HANDOVER_PENDING', 'PAYMENT', $3)`,
          [item.manager_id, `${staffUser.name} collected $${collected.toFixed(2)} for Order #${item.order_id.slice(0, 8)}.`, payment.id]
        );
      }

      await client.query('COMMIT');
      return { order_id: item.order_id, payment_status: paymentStatus, collected_amount: collected };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async failDeliveryItem(itemId, staffUser, { failure_reason }) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const itemRes = await client.query(
        `SELECT lai.*, la.staff_id
         FROM logistics_assignment_items lai
         JOIN logistics_assignments la ON lai.assignment_id = la.id
         WHERE lai.id = $1 AND la.assignment_type = 'CUSTOMER_DELIVERY'`,
        [itemId]
      );
      const item = itemRes.rows[0];
      if (!item) throw new AppError('Delivery item not found.', 404);
      if (item.staff_id !== staffUser.id) {
        throw new AppError('Forbidden: Not your delivery assignment.', 403);
      }

      await client.query(
        `UPDATE logistics_assignment_items SET status = 'FAILED', failure_reason = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
        [itemId, failure_reason]
      );
      await client.query(
        `UPDATE orders SET status = 'READY_FOR_DELIVERY', updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
        [item.order_id]
      );
      await client.query(
        `INSERT INTO order_status_history (order_id, status, notes, changed_by)
         VALUES ($1, 'READY_FOR_DELIVERY', $2, $3)`,
        [item.order_id, `Delivery failed: ${failure_reason}`, staffUser.id]
      );

      await client.query('COMMIT');
      return { order_id: item.order_id, status: ORDER_STATUS.READY_FOR_DELIVERY };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },
};
