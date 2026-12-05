import { pool, query } from '../../config/db.js';
import { AppError } from '../../shared/utils/AppError.js';
import { auditLogsService } from '../auditLogs/auditLogs.service.js';

export const paymentsService = {
  async listBranchHandovers(branchId, { status } = {}) {
    const params = [];
    const conditions = [];
    if (branchId) {
      params.push(branchId);
      conditions.push(`ch.branch_id = $${params.length}`);
    }
    if (status) {
      params.push(status);
      conditions.push(`ch.status = $${params.length}`);
    }
    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const res = await query(
      `SELECT ch.*,
              u.name AS staff_name, u.phone AS staff_phone,
              v.name AS verified_by_name,
              p.expected_amount, p.collected_amount, p.payment_status
       FROM cash_handovers ch
       JOIN users u ON ch.staff_id = u.id
       JOIN payments p ON ch.payment_id = p.id
       LEFT JOIN users v ON ch.verified_by = v.id
       ${where}
       ORDER BY CASE WHEN ch.status = 'PENDING_VERIFICATION' THEN 0 ELSE 1 END, ch.created_at DESC`,
      params
    );
    return res.rows;
  },

  async verifyHandover(handoverId, branchId, { status, notes }, actor) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const existingRes = await client.query(`SELECT * FROM cash_handovers WHERE id = $1`, [handoverId]);
      const handover = existingRes.rows[0];
      if (!handover) throw new AppError('Cash handover record not found.', 404);
      if (branchId && handover.branch_id !== branchId) {
        throw new AppError('Forbidden: Cannot verify cash handover for another branch.', 403);
      }

      const updated = await client.query(
        `UPDATE cash_handovers
         SET status = $2, verified_by = $3, verified_at = CURRENT_TIMESTAMP, notes = COALESCE($4, notes)
         WHERE id = $1
         RETURNING *`,
        [handoverId, status, actor.id, notes || null]
      );

      await auditLogsService.log(
        {
          actorId: actor.id,
          actorRole: actor.role,
          action: `CASH_HANDOVER_${status}`,
          entityType: 'CASH_HANDOVER',
          entityId: handoverId,
          branchId: handover.branch_id,
          metadata: { amount: Number(handover.amount), order_id: handover.order_id },
        },
        client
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

  async getStaffCollections(staffId) {
    const res = await query(
      `SELECT ch.*, p.expected_amount, p.payment_status
       FROM cash_handovers ch
       JOIN payments p ON ch.payment_id = p.id
       WHERE ch.staff_id = $1
       ORDER BY ch.created_at DESC`,
      [staffId]
    );
    return res.rows;
  },
};
