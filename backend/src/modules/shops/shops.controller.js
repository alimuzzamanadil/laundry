import { shopsService } from './shops.service.js';
import { shopOperationsService } from './shopOperations.service.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';

export const shopsController = {
  getAll: asyncHandler(async (req, res) => {
    const { serviceId, search, area, minRating } = req.query;
    const shops = await shopsService.listShops({ serviceId, search, area, minRating });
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
    const orders = await shopsService.getMyShopOrders(req.user.id, req.query);
    res.status(200).json({ success: true, count: orders.length, data: orders });
  }),

  updateMyOrderStatus: asyncHandler(async (req, res) => {
    const { status, notes } = req.body;
    const updated = await shopsService.updateMyShopOrderStatus(req.user.id, req.params.orderId, status, notes);
    res.status(200).json({ success: true, data: updated });
  }),

  getReviews: asyncHandler(async (req, res) => {
    const reviews = await shopsService.listShopReviews(req.params.id);
    res.status(200).json({ success: true, data: reviews });
  }),

  createReview: asyncHandler(async (req, res) => {
    const review = await shopsService.submitReview(req.params.id, req.user.id, req.body);
    res.status(201).json({ success: true, data: review });
  }),

  checkAvailability: asyncHandler(async (req, res) => {
    const { pickup_date, delivery_date } = req.query;
    const result = await shopsService.checkDeliveryAvailability(req.params.id, pickup_date, delivery_date);
    res.status(200).json({ success: true, ...result });
  }),

  getWeeklyHours: asyncHandler(async (req, res) => {
    const data = await shopOperationsService.getWeeklyHours(req.user.id);
    res.status(200).json({ success: true, data });
  }),

  saveWeeklyHours: asyncHandler(async (req, res) => {
    const data = await shopOperationsService.saveWeeklyHours(req.user.id, req.body.shifts);
    res.status(200).json({ success: true, data });
  }),

  listExceptions: asyncHandler(async (req, res) => {
    const data = await shopOperationsService.listExceptions(req.user.id);
    res.status(200).json({ success: true, data });
  }),

  createException: asyncHandler(async (req, res) => {
    const result = await shopOperationsService.createException(req.user.id, req.body);
    res.status(result.conflict_detected ? 200 : 201).json({ success: true, ...result });
  }),

  deleteException: asyncHandler(async (req, res) => {
    const data = await shopOperationsService.deleteException(req.user.id, req.params.exceptionId);
    res.status(200).json({ success: true, data });
  }),

  updateAcceptance: asyncHandler(async (req, res) => {
    const data = await shopOperationsService.updateAcceptance(req.user.id, req.body);
    res.status(200).json({ success: true, data });
  }),

  updateCapacity: asyncHandler(async (req, res) => {
    const data = await shopOperationsService.updateCapacity(req.user.id, req.body);
    res.status(200).json({ success: true, data });
  }),

  getCapacityStatus: asyncHandler(async (req, res) => {
    const data = await shopOperationsService.getCapacityStatus(req.user.id);
    res.status(200).json({ success: true, data });
  }),

  getAnalytics: asyncHandler(async (req, res) => {
    const data = await shopOperationsService.getAnalytics(req.user.id);
    res.status(200).json({ success: true, data });
  }),

  updateOrderNotes: asyncHandler(async (req, res) => {
    const data = await shopOperationsService.updateOrderNotesOrIssue(req.user.id, req.params.orderId, req.body);
    res.status(200).json({ success: true, data });
  }),
};
