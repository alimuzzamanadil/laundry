import { reportsService } from './reports.service.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';

export const reportsController = {
  overview: asyncHandler(async (req, res) => {
    const data = await reportsService.getPlatformOverview();
    res.status(200).json({ success: true, data });
  }),

  branch: asyncHandler(async (req, res) => {
    const data = await reportsService.getBranchReport(req.branchId);
    res.status(200).json({ success: true, data });
  }),

  shop: asyncHandler(async (req, res) => {
    const data = await reportsService.getShopReport(req.user.id);
    res.status(200).json({ success: true, data });
  }),
};
