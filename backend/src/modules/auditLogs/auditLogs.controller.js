import { auditLogsService } from './auditLogs.service.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';
import { USER_ROLES } from '../../shared/constants/orderStatus.js';

export const auditLogsController = {
  list: asyncHandler(async (req, res) => {
    const branchId = req.user.role === USER_ROLES.ADMIN ? req.query.branch_id : req.user.branch_id;
    const logs = await auditLogsService.listLogs({
      branchId: branchId || null,
      entityType: req.query.entity_type || null,
      limit: req.query.limit,
    });
    res.status(200).json({ success: true, logs });
  }),
};
