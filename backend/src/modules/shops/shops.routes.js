import { Router } from 'express';
import { shopsController } from './shops.controller.js';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { validate } from '../../shared/middleware/validate.js';
import {
  registerShopSchema,
  updateMyShopSchema,
  upsertShopServiceSchema,
  createReviewSchema,
  weeklyHoursSchema,
  createExceptionSchema,
  updateAcceptanceSchema,
  updateCapacitySchema,
  updateOrderNotesSchema,
} from './shops.validation.js';
import { updateStatusSchema } from '../orders/orders.validation.js';

const router = Router();

router.get('/', shopsController.getAll);
router.get('/my-shop', authenticate, shopsController.getMyShop);
router.patch('/my-shop', authenticate, validate(updateMyShopSchema), shopsController.updateMyShop);
router.get('/my-shop/weekly-hours', authenticate, shopsController.getWeeklyHours);
router.put('/my-shop/weekly-hours', authenticate, validate(weeklyHoursSchema), shopsController.saveWeeklyHours);
router.get('/my-shop/exceptions', authenticate, shopsController.listExceptions);
router.post('/my-shop/exceptions', authenticate, validate(createExceptionSchema), shopsController.createException);
router.delete('/my-shop/exceptions/:exceptionId', authenticate, shopsController.deleteException);
router.patch('/my-shop/acceptance', authenticate, validate(updateAcceptanceSchema), shopsController.updateAcceptance);
router.patch('/my-shop/capacity', authenticate, validate(updateCapacitySchema), shopsController.updateCapacity);
router.get('/my-shop/capacity-status', authenticate, shopsController.getCapacityStatus);
router.get('/my-shop/analytics', authenticate, shopsController.getAnalytics);
router.post('/my-shop/services', authenticate, validate(upsertShopServiceSchema), shopsController.upsertMyShopService);
router.delete('/my-shop/services/:serviceId', authenticate, shopsController.removeMyShopService);
router.get('/my-orders', authenticate, shopsController.getMyOrders);
router.patch('/my-orders/:orderId/notes', authenticate, validate(updateOrderNotesSchema), shopsController.updateOrderNotes);
router.patch('/my-orders/:orderId/status', authenticate, validate(updateStatusSchema), shopsController.updateMyOrderStatus);
router.get('/:id/availability', shopsController.checkAvailability);
router.get('/:id/reviews', shopsController.getReviews);
router.post('/:id/reviews', authenticate, validate(createReviewSchema), shopsController.createReview);
router.get('/:id', shopsController.getById);
router.post('/', authenticate, validate(registerShopSchema), shopsController.register);

export default router;
