import { paymentsService } from './payments.service.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';

export const paymentsController = {
  listHandovers: asyncHandler(async (req, res) => {
    const handovers = await paymentsService.listBranchHandovers(req.branchId, { status: req.query.status });
    res.status(200).json({ success: true, data: handovers });
  }),

  verifyHandover: asyncHandler(async (req, res) => {
    const updated = await paymentsService.verifyHandover(req.params.id, req.branchId, req.body, req.user);
    res.status(200).json({ success: true, data: updated });
  }),

  getMyCollections: asyncHandler(async (req, res) => {
    const collections = await paymentsService.getStaffCollections(req.user.id);
    res.status(200).json({ success: true, data: collections });
  }),
};
