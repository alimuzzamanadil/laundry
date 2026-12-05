import { shopProcessingService } from './shopProcessing.service.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';

export const shopProcessingController = {
  getAtBranch: asyncHandler(async (req, res) => {
    const orders = await shopProcessingService.getOrdersAtBranch(req.branchId);
    res.status(200).json({ success: true, data: orders });
  }),

  getMonitor: asyncHandler(async (req, res) => {
    const orders = await shopProcessingService.getBranchShopMonitor(req.branchId);
    res.status(200).json({ success: true, data: orders });
  }),

  handover: asyncHandler(async (req, res) => {
    const result = await shopProcessingService.handoverOrdersToShops({
      branchId: req.branchId,
      orderIds: req.body.order_ids,
      staffId: req.body.staff_id || null,
      actor: req.user,
    });
    res.status(200).json({ success: true, data: result });
  }),

  respond: asyncHandler(async (req, res) => {
    const result = await shopProcessingService.respondToHandover(req.user.id, req.params.orderId, req.body);
    res.status(200).json({ success: true, data: result });
  }),

  progress: asyncHandler(async (req, res) => {
    const result = await shopProcessingService.updateProcessingProgress(req.user.id, req.params.orderId, req.body);
    res.status(200).json({ success: true, data: result });
  }),
};
