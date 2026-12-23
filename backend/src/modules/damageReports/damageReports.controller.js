import { damageReportsService } from './damageReports.service.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';

export const damageReportsController = {
  create: asyncHandler(async (req, res) => {
    const report = await damageReportsService.createReport(req.user.id, req.body);
    res.status(201).json({ success: true, data: report });
  }),

  getMyReports: asyncHandler(async (req, res) => {
    const reports = await damageReportsService.listCustomerReports(req.user.id);
    res.status(200).json({ success: true, data: reports });
  }),

  listBranchReports: asyncHandler(async (req, res) => {
    const reports = await damageReportsService.listBranchReports(req.branchId, { status: req.query.status });
    res.status(200).json({ success: true, data: reports });
  }),

  respond: asyncHandler(async (req, res) => {
    const report = await damageReportsService.respondToReport(req.params.id, req.branchId, req.user, req.body);
    res.status(200).json({ success: true, data: report });
  }),

  verify: asyncHandler(async (req, res) => {
    const report = await damageReportsService.verifyReportFeedback(req.params.id, req.user.id, req.body);
    res.status(200).json({ success: true, data: report });
  }),
};
