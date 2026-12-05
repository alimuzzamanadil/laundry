import { deliveryService } from './delivery.service.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';

export const deliveryController = {
  assign: asyncHandler(async (req, res) => {
    const result = await deliveryService.assignStaff(req.body);
    res.status(201).json({ success: true, data: result });
  }),

  getMyTasks: asyncHandler(async (req, res) => {
    const tasks = await deliveryService.getStaffTasks(req.user.id);
    res.status(200).json({ success: true, data: tasks });
  }),

  updateStatus: asyncHandler(async (req, res) => {
    const { status, notes } = req.body;
    const updated = await deliveryService.updateTaskStatus(req.params.id, req.user, status, notes);
    res.status(200).json({ success: true, data: updated });
  }),

  // Multi-branch customer delivery endpoints
  getReady: asyncHandler(async (req, res) => {
    const orders = await deliveryService.getReadyForDelivery(req.branchId);
    res.status(200).json({ success: true, data: orders });
  }),

  getAssignments: asyncHandler(async (req, res) => {
    const assignments = await deliveryService.getBranchDeliveryAssignments(req.branchId);
    res.status(200).json({ success: true, data: assignments });
  }),

  createAssignment: asyncHandler(async (req, res) => {
    const assignment = await deliveryService.createCustomerDeliveryAssignment({
      branchId: req.branchId,
      staffId: req.body.staff_id,
      orderIds: req.body.order_ids,
      notes: req.body.notes,
      actor: req.user,
    });
    res.status(201).json({ success: true, data: assignment });
  }),

  getMyCustomerDeliveries: asyncHandler(async (req, res) => {
    const tasks = await deliveryService.getStaffCustomerDeliveries(req.user.id);
    res.status(200).json({ success: true, data: tasks });
  }),

  dispatchItem: asyncHandler(async (req, res) => {
    const result = await deliveryService.dispatchDeliveryItem(req.params.itemId, req.user);
    res.status(200).json({ success: true, data: result });
  }),

  completeItem: asyncHandler(async (req, res) => {
    const result = await deliveryService.completeDeliveryItem(req.params.itemId, req.user, req.body);
    res.status(200).json({ success: true, data: result });
  }),

  failItem: asyncHandler(async (req, res) => {
    const result = await deliveryService.failDeliveryItem(req.params.itemId, req.user, req.body);
    res.status(200).json({ success: true, data: result });
  }),
};
