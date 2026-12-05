import { shopCollectionService } from './shopCollection.service.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';

export const shopCollectionController = {
  getReady: asyncHandler(async (req, res) => {
    const orders = await shopCollectionService.getReadyForCollection(req.branchId);
    res.status(200).json({ success: true, data: orders });
  }),

  getAssignments: asyncHandler(async (req, res) => {
    const assignments = await shopCollectionService.getBranchCollectionAssignments(req.branchId);
    res.status(200).json({ success: true, data: assignments });
  }),

  createAssignment: asyncHandler(async (req, res) => {
    const assignment = await shopCollectionService.createCollectionAssignment({
      branchId: req.branchId,
      staffId: req.body.staff_id,
      orderIds: req.body.order_ids,
      notes: req.body.notes,
      actor: req.user,
    });
    res.status(201).json({ success: true, data: assignment });
  }),

  getMyTasks: asyncHandler(async (req, res) => {
    const tasks = await shopCollectionService.getStaffCollectionTasks(req.user.id);
    res.status(200).json({ success: true, data: tasks });
  }),

  updateItemStatus: asyncHandler(async (req, res) => {
    const item = await shopCollectionService.updateCollectionItemStatus(req.params.itemId, req.user, req.body);
    res.status(200).json({ success: true, data: item });
  }),

  returnToBranch: asyncHandler(async (req, res) => {
    const assignment = await shopCollectionService.confirmReturnToBranch(req.params.id, req.user);
    res.status(200).json({ success: true, data: assignment });
  }),

  verifyReceipt: asyncHandler(async (req, res) => {
    const result = await shopCollectionService.verifyCollectionReceipt({
      branchId: req.branchId,
      orderIds: req.body.order_ids,
      notes: req.body.notes,
      actor: req.user,
    });
    res.status(200).json({ success: true, data: result });
  }),
};
