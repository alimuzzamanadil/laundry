import { deliveryStaffService } from './deliveryStaff.service.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';

export const deliveryStaffController = {
  list: asyncHandler(async (req, res) => {
    const staff = await deliveryStaffService.listByBranch(req.branchId);
    res.status(200).json({ success: true, data: staff });
  }),

  listUnassigned: asyncHandler(async (req, res) => {
    const staff = await deliveryStaffService.listUnassigned();
    res.status(200).json({ success: true, data: staff });
  }),

  assignToBranch: asyncHandler(async (req, res) => {
    const staff = await deliveryStaffService.assignToBranch(req.params.id, req.branchId || req.body?.branch_id);
    res.status(200).json({ success: true, data: staff });
  }),

  unassignFromBranch: asyncHandler(async (req, res) => {
    const staff = await deliveryStaffService.unassignFromBranch(req.params.id, req.branchId);
    res.status(200).json({ success: true, data: staff });
  }),

  create: asyncHandler(async (req, res) => {
    const staff = await deliveryStaffService.createForBranch(req.branchId || req.body.branch_id, req.body);
    res.status(201).json({ success: true, data: staff });
  }),

  update: asyncHandler(async (req, res) => {
    const staff = await deliveryStaffService.updateStaff(req.params.id, req.branchId, req.body);
    res.status(200).json({ success: true, data: staff });
  }),
};
