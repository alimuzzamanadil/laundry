import { pickupService } from './pickup.service.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';

export const pickupController = {
  getPending: asyncHandler(async (req, res) => {
    const orders = await pickupService.getPendingPickups(req.branchId);
    res.status(200).json({ success: true, data: orders });
  }),

  getAssignments: asyncHandler(async (req, res) => {
    const assignments = await pickupService.getBranchPickupAssignments(req.branchId);
    res.status(200).json({ success: true, data: assignments });
  }),

  createAssignment: asyncHandler(async (req, res) => {
    const assignment = await pickupService.createPickupAssignment({
      branchId: req.branchId,
      staffId: req.body.staff_id,
      orderIds: req.body.order_ids,
      notes: req.body.notes,
      actor: req.user,
    });
    res.status(201).json({ success: true, data: assignment });
  }),

  getMyTasks: asyncHandler(async (req, res) => {
    const tasks = await pickupService.getStaffPickupTasks(req.user.id);
    res.status(200).json({ success: true, data: tasks });
  }),

  updateItemStatus: asyncHandler(async (req, res) => {
    const item = await pickupService.updatePickupItemStatus(req.params.itemId, req.user, req.body);
    res.status(200).json({ success: true, data: item });
  }),

  returnToBranch: asyncHandler(async (req, res) => {
    const assignment = await pickupService.confirmReturnToBranch(req.params.id, req.user);
    res.status(200).json({ success: true, data: assignment });
  }),

  verifyReceipt: asyncHandler(async (req, res) => {
    const result = await pickupService.verifyBranchReceipt({
      branchId: req.branchId,
      orderIds: req.body.order_ids,
      notes: req.body.notes,
      actor: req.user,
    });
    res.status(200).json({ success: true, data: result });
  }),
};
