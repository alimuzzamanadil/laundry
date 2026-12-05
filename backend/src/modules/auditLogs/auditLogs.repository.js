import { query } from '../../config/db.js';

export const auditLogsRepository = {
  async create({ actorId = null, actorRole = null, action, entityType, entityId = null, branchId = null, metadata = null }, client = null) {
    const exec = client ? client.query.bind(client) : query;
    const res = await exec(
      `INSERT INTO audit_logs (actor_id, actor_role, action, entity_type, entity_id, branch_id, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [actorId, actorRole, action, entityType, entityId, branchId, metadata ? JSON.stringify(metadata) : null]
    );
    return res.rows[0];
  },

  async findAll({ branchId = null, entityType = null, limit = 100 } = {}) {
    const params = [];
    const conditions = [];

    if (branchId) {
      params.push(branchId);
      conditions.push(`al.branch_id = $${params.length}`);
    }
    if (entityType) {
      params.push(entityType);
      conditions.push(`al.entity_type = $${params.length}`);
    }

    params.push(Math.min(Number(limit) || 100, 500));
    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const res = await query(
      `SELECT al.*, u.name AS actor_name, u.email AS actor_email
       FROM audit_logs al
       LEFT JOIN users u ON al.actor_id = u.id
       ${where}
       ORDER BY al.created_at DESC
       LIMIT $${params.length}`,
      params
    );
    return res.rows;
  },
};
