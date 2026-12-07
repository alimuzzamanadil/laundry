import { adminService } from './admin.service.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';

export const adminController = {
  getStats: asyncHandler(async (req, res) => {
    const stats = await adminService.getDashboardStats();
    res.status(200).json({ success: true, data: stats });
  }),

  getOrders: asyncHandler(async (req, res) => {
    const orders = await adminService.getAllOrders(req.query);
    res.status(200).json({ success: true, count: orders.length, data: orders });
  }),

  updateOrderStatus: asyncHandler(async (req, res) => {
    const { status, notes } = req.body;
    const updated = await adminService.updateOrderStatus(req.params.id, status, notes, req.user.id);
    res.status(200).json({ success: true, data: updated });
  }),

  getStaff: asyncHandler(async (req, res) => {
    const staff = await adminService.getStaffList();
    res.status(200).json({ success: true, data: staff });
  }),

  createStaff: asyncHandler(async (req, res) => {
    const staff = await adminService.createStaff(req.body);
    res.status(201).json({ success: true, data: staff });
  }),

  getManagers: asyncHandler(async (req, res) => {
    const managers = await adminService.getManagerList();
    res.status(200).json({ success: true, data: managers });
  }),

  createManager: asyncHandler(async (req, res) => {
    const manager = await adminService.createManager(req.body);
    res.status(201).json({ success: true, data: manager });
  }),

  getShopRequests: asyncHandler(async (req, res) => {
    const shops = await adminService.getShopRequests(req.query);
    res.status(200).json({ success: true, count: shops.length, data: shops });
  }),

  approveShop: asyncHandler(async (req, res) => {
    const shop = await adminService.approveShop(req.params.id, req.body?.branch_id || null);
    res.status(200).json({ success: true, data: shop });
  }),

  rejectShop: asyncHandler(async (req, res) => {
    const shop = await adminService.rejectShop(req.params.id, req.body?.reason);
    res.status(200).json({ success: true, data: shop });
  }),

  toggleShopActive: asyncHandler(async (req, res) => {
    const shop = await adminService.toggleShopActive(req.params.id);
    res.status(200).json({ success: true, data: shop });
  }),

  assignShopBranch: asyncHandler(async (req, res) => {
    const shop = await adminService.assignShopBranch(req.params.id, req.body?.branch_id || null);
    res.status(200).json({ success: true, data: shop });
  }),

  getDeliveryPricing: asyncHandler(async (req, res) => {
    const pricing = await adminService.getDeliveryPricing();
    res.status(200).json({ success: true, data: pricing });
  }),

  updateDeliveryPricing: asyncHandler(async (req, res) => {
    const pricing = await adminService.updateDeliveryPricing(req.body, req.user.id);
    res.status(200).json({ success: true, data: pricing });
  }),
};
