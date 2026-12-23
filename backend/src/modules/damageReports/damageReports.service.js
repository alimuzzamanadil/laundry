import { pool, query } from '../../config/db.js';
import { AppError } from '../../shared/utils/AppError.js';
import { auditLogsService } from '../auditLogs/auditLogs.service.js';
import { emitToUser } from '../../shared/utils/socket.js';

export const damageReportsService = {
  async createReport(customerId, data) {
    const client = await pool.connect();
    let managerId = null;
    let managerNotif = null;
    try {
      await client.query('BEGIN');

      const ordRes = await client.query(
        `SELECT o.id, o.user_id, o.branch_id, o.shop_id, o.status, b.manager_id
         FROM orders o
         LEFT JOIN branches b ON o.branch_id = b.id
         WHERE o.id = $1`,
        [data.order_id]
      );
      const order = ordRes.rows[0];
      if (!order) throw new AppError('Order not found.', 404);
      if (order.user_id !== customerId) {
        throw new AppError('Forbidden: You can only report damage on your own orders.', 403);
      }
      if (order.status !== 'DELIVERED') {
        throw new AppError('Damage reports can only be submitted after the order is DELIVERED.', 400);
      }
      if (!order.branch_id) {
        throw new AppError('Order is not linked to a logistics branch.', 400);
      }

      const existing = await client.query(
        `SELECT id FROM damage_reports WHERE order_id = $1`,
        [order.id]
      );
      if (existing.rows[0]) {
        throw new AppError('A damage report has already been submitted for this order.', 409);
      }

      const insertRes = await client.query(
        `INSERT INTO damage_reports (
           order_id, branch_id, customer_id, shop_id,
           contact_phone, contact_email, severity, description, status
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'OPEN')
         RETURNING *`,
        [
          order.id,
          order.branch_id,
          customerId,
          order.shop_id || null,
          data.contact_phone.trim(),
          data.contact_email.trim(),
          data.severity,
          data.description.trim(),
        ]
      );
      const report = insertRes.rows[0];

      if (order.manager_id) {
        managerId = order.manager_id;
        const nRes = await client.query(
          `INSERT INTO notifications (user_id, title, message, type, reference_type, reference_id)
           VALUES ($1, $2, $3, 'DAMAGE_REPORT', 'ORDER', $4)
           RETURNING *`,
          [
            managerId,
            `New ${data.severity} Damage Report`,
            `Customer reported ${data.severity.toLowerCase()} cloth damage on Order #${order.id.slice(0, 8)}.`,
            order.id,
          ]
        );
        managerNotif = nRes.rows[0];
      }

      await auditLogsService.log(
        {
          actorId: customerId,
          actorRole: 'CUSTOMER',
          action: 'DAMAGE_REPORT_SUBMITTED',
          entityType: 'DAMAGE_REPORT',
          entityId: report.id,
          branchId: order.branch_id,
          metadata: { order_id: order.id, severity: data.severity },
        },
        client
      );

      await client.query('COMMIT');
      if (managerNotif) {
        emitToUser(managerId, 'notification', managerNotif);
      }
      return report;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async listCustomerReports(customerId) {
    const res = await query(
      `SELECT dr.*, o.total_amount, sh.name AS shop_name, b.name AS branch_name
       FROM damage_reports dr
       JOIN orders o ON dr.order_id = o.id
       LEFT JOIN shops sh ON dr.shop_id = sh.id
       LEFT JOIN branches b ON dr.branch_id = b.id
       WHERE dr.customer_id = $1
       ORDER BY dr.created_at DESC`,
      [customerId]
    );
    return res.rows;
  },

  async listBranchReports(branchId, { status } = {}) {
    const params = [];
    const conditions = [];
    if (branchId) {
      params.push(branchId);
      conditions.push(`dr.branch_id = $${params.length}`);
    }
    if (status) {
      params.push(status);
      conditions.push(`dr.status = $${params.length}`);
    }
    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const res = await query(
      `SELECT dr.*,
              o.total_amount, o.pickup_date, o.delivery_date,
              u.name AS customer_name,
              sh.name AS shop_name,
              b.name AS branch_name,
              p.payment_status, p.collected_amount
       FROM damage_reports dr
       JOIN orders o ON dr.order_id = o.id
       JOIN users u ON dr.customer_id = u.id
       LEFT JOIN shops sh ON dr.shop_id = sh.id
       LEFT JOIN branches b ON dr.branch_id = b.id
       LEFT JOIN payments p ON p.order_id = o.id
       ${where}
       ORDER BY CASE WHEN dr.status = 'OPEN' THEN 0 WHEN dr.status = 'DISPUTED' THEN 1 ELSE 2 END, dr.created_at DESC`,
      params
    );
    return res.rows;
  },

  async respondToReport(reportId, branchId, actor, { manager_feedback, refund_amount, refund_status }) {
    const client = await pool.connect();
    let customerNotif = null;
    let customerId = null;
    try {
      await client.query('BEGIN');

      const existingRes = await client.query(
        `SELECT dr.*, o.total_amount
         FROM damage_reports dr
         JOIN orders o ON dr.order_id = o.id
         WHERE dr.id = $1`,
        [reportId]
      );
      const report = existingRes.rows[0];
      if (!report) throw new AppError('Damage report not found.', 404);
      if (branchId && report.branch_id !== branchId) {
        throw new AppError('Forbidden: Damage report belongs to another branch.', 403);
      }

      const maxOrderTotal = Number(report.total_amount || 0);
      const amount = Number(refund_amount || 0);
      if (amount > maxOrderTotal) {
        throw new AppError(`Refund amount cannot exceed the order total ($${maxOrderTotal.toFixed(2)}).`, 400);
      }
      if (amount > 0 && refund_status === 'NONE') {
        throw new AppError('Select APPROVED or PAID refund status when issuing a refund amount.', 400);
      }

      const effectiveRefundStatus = amount === 0 ? 'NONE' : refund_status;
      const updatedRes = await client.query(
        `UPDATE damage_reports
         SET status = 'MANAGER_RESPONDED',
             manager_feedback = $2,
             refund_amount = $3,
             refund_status = $4,
             responded_by = $5,
             responded_at = CURRENT_TIMESTAMP,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1
         RETURNING *`,
        [reportId, manager_feedback.trim(), amount, effectiveRefundStatus, actor.id]
      );

      if (amount > 0 && effectiveRefundStatus === 'PAID') {
        await client.query(
          `UPDATE payments
           SET payment_status = 'REFUNDED', updated_at = CURRENT_TIMESTAMP
           WHERE order_id = $1`,
          [report.order_id]
        );
      }

      customerId = report.customer_id;
      const refundNote = amount > 0 ? ` Refund: $${amount.toFixed(2)} (${effectiveRefundStatus}).` : '';
      const nRes = await client.query(
        `INSERT INTO notifications (user_id, title, message, type, reference_type, reference_id)
         VALUES ($1, 'Damage Report Feedback Received', $2, 'DAMAGE_FEEDBACK', 'ORDER', $3)
         RETURNING *`,
        [
          customerId,
          `Branch manager responded to your damage report on Order #${report.order_id.slice(0, 8)}.${refundNote} Please verify.`,
          report.order_id,
        ]
      );
      customerNotif = nRes.rows[0];

      await auditLogsService.log(
        {
          actorId: actor.id,
          actorRole: actor.role,
          action: 'DAMAGE_REPORT_RESPONDED',
          entityType: 'DAMAGE_REPORT',
          entityId: reportId,
          branchId: report.branch_id,
          metadata: { order_id: report.order_id, refund_amount: amount, refund_status: effectiveRefundStatus },
        },
        client
      );

      await client.query('COMMIT');
      if (customerNotif) {
        emitToUser(customerId, 'notification', customerNotif);
      }
      return updatedRes.rows[0];
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async verifyReportFeedback(reportId, customerId, { verified, customer_verification_notes }) {
    const client = await pool.connect();
    let managerId = null;
    let managerNotif = null;
    try {
      await client.query('BEGIN');

      const existingRes = await client.query(
        `SELECT dr.*, b.manager_id
         FROM damage_reports dr
         LEFT JOIN branches b ON dr.branch_id = b.id
         WHERE dr.id = $1`,
        [reportId]
      );
      const report = existingRes.rows[0];
      if (!report) throw new AppError('Damage report not found.', 404);
      if (report.customer_id !== customerId) {
        throw new AppError('Forbidden: You can only verify your own damage reports.', 403);
      }
      if (!['MANAGER_RESPONDED', 'DISPUTED'].includes(report.status)) {
        throw new AppError('You can verify feedback only after the branch manager responds.', 400);
      }

      const nextStatus = verified ? 'CUSTOMER_VERIFIED' : 'DISPUTED';
      const updatedRes = await client.query(
        `UPDATE damage_reports
         SET status = $2,
             customer_verification_notes = $3,
             verified_at = CURRENT_TIMESTAMP,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1
         RETURNING *`,
        [reportId, nextStatus, customer_verification_notes?.trim() || null]
      );

      if (report.manager_id) {
        managerId = report.manager_id;
        const nRes = await client.query(
          `INSERT INTO notifications (user_id, title, message, type, reference_type, reference_id)
           VALUES ($1, $2, $3, 'DAMAGE_VERIFIED', 'ORDER', $4)
           RETURNING *`,
          [
            managerId,
            verified ? 'Customer Verified Resolution' : 'Customer Disputed Resolution',
            `Customer ${verified ? 'verified' : 'disputed'} your feedback on Order #${report.order_id.slice(0, 8)}.`,
            report.order_id,
          ]
        );
        managerNotif = nRes.rows[0];
      }

      await client.query('COMMIT');
      if (managerNotif) {
        emitToUser(managerId, 'notification', managerNotif);
      }
      return updatedRes.rows[0];
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },
};
