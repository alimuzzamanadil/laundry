import { shopsService } from './shops.service.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';

export const shopsController = {
  getAll: asyncHandler(async (req, res) => {
    const { serviceId, search } = req.query;
    const shops = await shopsService.listShops({ serviceId, search });
    res.status(200).json({ success: true, count: shops.length, data: shops });
  }),

  getById: asyncHandler(async (req, res) => {
    const shop = await shopsService.getShopDetails(req.params.id);
    res.status(200).json({ success: true, data: shop });
  }),

  register: asyncHandler(async (req, res) => {
    const shop = await shopsService.registerShop(req.user.id, req.user.role, req.body);
    res.status(201).json({ success: true, data: shop });
  }),

  getMyShop: asyncHandler(async (req, res) => {
    const shop = await shopsService.getMyShop(req.user.id);
    res.status(200).json({ success: true, data: shop });
  }),

  updateMyShop: asyncHandler(async (req, res) => {
    const shop = await shopsService.updateMyShop(req.user.id, req.body);
    res.status(200).json({ success: true, data: shop });
  }),

  upsertMyShopService: asyncHandler(async (req, res) => {
    const shop = await shopsService.upsertMyShopService(req.user.id, req.body);
    res.status(200).json({ success: true, data: shop });
  }),

  removeMyShopService: asyncHandler(async (req, res) => {
    const shop = await shopsService.removeMyShopService(req.user.id, req.params.serviceId);
    res.status(200).json({ success: true, data: shop });
  }),

  getMyOrders: asyncHandler(async (req, res) => {
    const orders = await shopsService.getMyShopOrders(req.user.id);
    res.status(200).json({ success: true, count: orders.length, data: orders });
  }),

  updateMyOrderStatus: asyncHandler(async (req, res) => {
    const { status, notes } = req.body;
    const updated = await shopsService.updateMyShopOrderStatus(req.user.id, req.params.orderId, status, notes);
    res.status(200).json({ success: true, data: updated });
  }),
};
