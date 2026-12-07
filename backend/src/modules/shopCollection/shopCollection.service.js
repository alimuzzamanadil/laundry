import { pool, query } from '../../config/db.js';
import { AppError } from '../../shared/utils/AppError.js';
import { ORDER_STATUS } from '../../shared/constants/orderStatus.js';
import { emitToUser } from '../../shared/utils/socket.js';

export const shopCollectionService = {
  async getReadyForCollection(branchId) {
    const params = [];
    let branchFilter = '';
    if (branchId) {
      params.push(branchId);
      branchFilter = 'AND o.branch_id = $1';
    }
    const res = await query(
      `SELECT o.id, o.status, o.shop_id, o.branch_id, o.updated_at,
              sh.name AS shop_name, sh.location AS shop_location, sh.phone AS shop_phone,
              sh.latitude AS shop_lat, sh.longitude AS shop_lng,
              u.name AS customer_name
       FROM orders o
       JOIN shops sh ON o.shop_id = sh.id
       JOIN users u ON o.user_id = u.id
       WHERE o.status = 'READY_FOR_COLLECTION' ${branchFilter}
       ORDER BY sh.name ASC, o.updated_at ASC`,
      params
    );
    return res.rows;
  },

  async getBranchCollectionAssignments(branchId) {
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
                    'shop_name', sh.name,
                    'shop_location', sh.location,
                    'customer_name', cu.name
                  )
                ) FILTER (WHERE lai.id IS NOT NULL),
                '[]'::json
              ) AS items
       FROM logistics_assignments la
       JOIN users u ON la.staff_id = u.id
       LEFT JOIN logistics_assignment_items lai ON la.id = lai.assignment_id
       LEFT JOIN orders o ON lai.order_id = o.id
       LEFT JOIN shops sh ON o.shop_id = sh.id
       LEFT JOIN users cu ON o.user_id = cu.id
       WHERE la.assignment_type = 'SHOP_COLLECTION' ${branchFilter}
       GROUP BY la.id, u.name, u.phone
       ORDER BY la.assigned_at DESC`,
      params
    );
    return res.rows;
  },

  async createCollectionAssignment({ branchId, staffId, orderIds, notes, actor }) {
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
        `SELECT id, branch_id, shop_id, status FROM orders WHERE id = ANY($1::uuid[])`,
        [orderIds]
      );
      if (ordersRes.rows.length !== orderIds.length) {
        throw new AppError('One or more selected orders were not found.', 404);
      }
      for (const ord of ordersRes.rows) {
        if (ord.branch_id !== effectiveBranchId) {
          throw new AppError('Cannot assign orders belonging to another branch.', 403);
        }
        if (ord.status !== ORDER_STATUS.READY_FOR_COLLECTION) {
          throw new AppError(`Order #${ord.id.slice(0, 8)} is not READY_FOR_COLLECTION.`, 400);
        }
      }

      const assignRes = await client.query(
        `INSERT INTO logistics_assignments (branch_id, staff_id, assigned_by, assignment_type, status, notes)
         VALUES ($1, $2, $3, 'SHOP_COLLECTION', 'ASSIGNED', $4)
         RETURNING *`,
        [effectiveBranchId, staffId, actor.id, notes || null]
      );
      const assignment = assignRes.rows[0];

      for (const ord of ordersRes.rows) {
        await client.query(
          `INSERT INTO logistics_assignment_items (assignment_id, order_id, shop_id, status)
           VALUES ($1, $2, $3, 'PENDING')`,
          [assignment.id, ord.id, ord.shop_id]
        );
        await client.query(
          `UPDATE orders SET status = 'COLLECTION_ASSIGNED', updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
          [ord.id]
        );
        await client.query(
          `INSERT INTO order_status_history (order_id, status, notes, changed_by)
           VALUES ($1, 'COLLECTION_ASSIGNED', $2, $3)`,
          [ord.id, `Assigned to ${staff.name} for shop collection`, actor.id]
        );
      }

      const notifRes = await client.query(
        `INSERT INTO notifications (user_id, title, message, type, reference_type, reference_id)
         VALUES ($1, 'New Shop Collection Task', $2, 'SHOP_COLLECTION', 'ASSIGNMENT', $3)
         RETURNING *`,
        [staffId, `You have been assigned ${orderIds.length} shop collection order(s).`, assignment.id]
      );

      await client.query('COMMIT');
      emitToUser(staffId, 'notification', notifRes.rows[0]);
      return assignment;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async getStaffCollectionTasks(staffId) {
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
                    'shop_name', sh.name,
                    'shop_location', sh.location,
                    'shop_phone', sh.phone,
                    'customer_name', cu.name
                  )
                ) FILTER (WHERE lai.id IS NOT NULL),
                '[]'::json
              ) AS items
       FROM logistics_assignments la
       LEFT JOIN logistics_assignment_items lai ON la.id = lai.assignment_id
       LEFT JOIN orders o ON lai.order_id = o.id
       LEFT JOIN shops sh ON o.shop_id = sh.id
       LEFT JOIN users cu ON o.user_id = cu.id
       WHERE la.staff_id = $1 AND la.assignment_type = 'SHOP_COLLECTION'
       GROUP BY la.id
       ORDER BY la.assigned_at DESC`,
      [staffId]
    );
    return res.rows;
  },

  async updateCollectionItemStatus(itemId, staffUser, { status, failure_reason }) {
    if (status === 'FAILED' && (!failure_reason || !failure_reason.trim())) {
      throw new AppError('Failure reason is required.', 400);
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const itemRes = await client.query(
        `SELECT lai.*, la.staff_id
         FROM logistics_assignment_items lai
         JOIN logistics_assignments la ON lai.assignment_id = la.id
         WHERE lai.id = $1 AND la.assignment_type = 'SHOP_COLLECTION'`,
        [itemId]
      );
      const item = itemRes.rows[0];
      if (!item) throw new AppError('Collection task item not found.', 404);
      if (item.staff_id !== staffUser.id) {
        throw new AppError('Forbidden: Not your collection task.', 403);
      }

      const updated = await client.query(
        `UPDATE logistics_assignment_items
         SET status = $2, failure_reason = $3, updated_at = CURRENT_TIMESTAMP
         WHERE id = $1
         RETURNING *`,
        [itemId, status, status === 'FAILED' ? failure_reason.trim() : null]
      );

      await client.query(
        `UPDATE logistics_assignments SET status = 'IN_PROGRESS' WHERE id = $1 AND status = 'ASSIGNED'`,
        [item.assignment_id]
      );

      const nextOrderStatus = status === 'COLLECTED' ? ORDER_STATUS.COLLECTED_FROM_SHOP : ORDER_STATUS.READY_FOR_COLLECTION;
      await client.query(
        `UPDATE orders SET status = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
        [item.order_id, nextOrderStatus]
      );
      await client.query(
        `INSERT INTO order_status_history (order_id, status, notes, changed_by)
         VALUES ($1, $2, $3, $4)`,
        [
          item.order_id,
          nextOrderStatus,
          status === 'COLLECTED'
            ? `Collected from shop by ${staffUser.name}`
            : `Shop collection failed: ${failure_reason.trim()}`,
          staffUser.id,
        ]
      );

      await client.query('COMMIT');
      return updated.rows[0];
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async confirmReturnToBranch(assignmentId, staffUser) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const assignRes = await client.query(
        `SELECT la.*, b.manager_id
         FROM logistics_assignments la
         JOIN branches b ON la.branch_id = b.id
         WHERE la.id = $1 AND la.assignment_type = 'SHOP_COLLECTION'`,
        [assignmentId]
      );
      const assignment = assignRes.rows[0];
      if (!assignment) throw new AppError('Collection assignment not found.', 404);
      if (assignment.staff_id !== staffUser.id) {
        throw new AppError('Forbidden: Not your assignment.', 403);
      }

      await client.query(
        `UPDATE logistics_assignment_items
         SET status = 'RETURNED_TO_BRANCH', updated_at = CURRENT_TIMESTAMP
         WHERE assignment_id = $1 AND status = 'COLLECTED'`,
        [assignmentId]
      );

      const pendingCountRes = await client.query(
        `SELECT COUNT(*)::int AS cnt FROM logistics_assignment_items WHERE assignment_id = $1 AND status = 'PENDING'`,
        [assignmentId]
      );
      const finalStatus = pendingCountRes.rows[0].cnt > 0 ? 'PARTIAL' : 'COMPLETED';

      const updated = await client.query(
        `UPDATE logistics_assignments
         SET status = $2, completed_at = CURRENT_TIMESTAMP
         WHERE id = $1
         RETURNING *`,
        [assignmentId, finalStatus]
      );

      if (assignment.manager_id) {
        await client.query(
          `INSERT INTO notifications (user_id, title, message, type, reference_type, reference_id)
           VALUES ($1, 'Completed Laundry Returned to Branch', $2, 'SHOP_COLLECTION_RETURNED', 'ASSIGNMENT', $3)`,
          [assignment.manager_id, `${staffUser.name} returned completed shop laundry to branch for verification.`, assignmentId]
        );
      }

      await client.query('COMMIT');
      return updated.rows[0];
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async verifyCollectionReceipt({ branchId, orderIds, notes, actor }) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const ordersRes = await client.query(
        `SELECT id, branch_id, user_id, status FROM orders WHERE id = ANY($1::uuid[])`,
        [orderIds]
      );
      if (ordersRes.rows.length !== orderIds.length) {
        throw new AppError('One or more orders not found.', 404);
      }

      for (const ord of ordersRes.rows) {
        if (branchId && ord.branch_id !== branchId) {
          throw new AppError('Cannot verify orders belonging to another branch.', 403);
        }
        if (ord.status !== ORDER_STATUS.COLLECTED_FROM_SHOP) {
          throw new AppError(`Order #${ord.id.slice(0, 8)} must be COLLECTED_FROM_SHOP before verification.`, 400);
        }

        await client.query(
          `INSERT INTO branch_receipts (branch_id, order_id, receipt_type, verified_by, notes)
           VALUES ($1, $2, 'FROM_SHOP_COLLECTION', $3, $4)`,
          [ord.branch_id, ord.id, actor.id, notes || 'Completed laundry verified at branch']
        );

        await client.query(
          `INSERT INTO order_status_history (order_id, status, notes, changed_by)
           VALUES ($1, 'RECEIVED_AT_BRANCH_AFTER_SERVICE', $2, $3)`,
          [ord.id, notes || 'Completed laundry received at branch', actor.id]
        );

        await client.query(
          `UPDATE orders SET status = 'READY_FOR_DELIVERY', updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
          [ord.id]
        );
        await client.query(
          `INSERT INTO order_status_history (order_id, status, notes, changed_by)
           VALUES ($1, 'READY_FOR_DELIVERY', 'Order is ready for final customer delivery', $2)`,
          [ord.id, actor.id]
        );

        await client.query(
          `INSERT INTO notifications (user_id, title, message, type, reference_type, reference_id)
           VALUES ($1, 'Your Laundry Is Ready!', $2, 'ORDER_READY', 'ORDER', $3)`,
          [ord.user_id, `Order #${ord.id.slice(0, 8)} is back at the branch and ready for delivery.`, ord.id]
        );
      }

      await client.query('COMMIT');
      return { verifiedCount: orderIds.length };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },
};
