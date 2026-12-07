import { ordersService } from './orders.service.js';
import { asyncHandler } from '../../shared/utils/asyncHandler.js';

export const ordersController = {
  create: asyncHandler(async (req, res) => {
    const order = await ordersService.placeOrder(req.user.id, req.body);
    res.status(201).json({
      success: true,
      data: order,
      estimated_pickup_window: '9:00 AM - 12:00 PM',
    });
  }),

  getMyOrders: asyncHandler(async (req, res) => {
    const orders = await ordersService.getUserOrders(req.user.id);
    res.status(200).json({ success: true, count: orders.length, data: orders });
  }),

  getDeliveryQuote: asyncHandler(async (req, res) => {
    const { shop_id, pickup_lat, pickup_lng } = req.query;
    const quote = await ordersService.getDeliveryQuote(shop_id, pickup_lat, pickup_lng);
    res.status(200).json({ success: true, data: quote });
  }),

  getById: asyncHandler(async (req, res) => {
    const order = await ordersService.getOrderDetails(req.params.id, req.user);
    res.status(200).json({ success: true, data: order });
  }),

  cancel: asyncHandler(async (req, res) => {
    const updated = await ordersService.cancelOrder(req.params.id, req.user);
    res.status(200).json({ success: true, data: updated });
  }),
};
