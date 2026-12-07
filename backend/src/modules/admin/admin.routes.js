import { Router } from 'express';
import { z } from 'zod';
import { adminController } from './admin.controller.js';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { authorize } from '../../shared/middleware/authorize.js';
import { validate } from '../../shared/middleware/validate.js';
import { registerSchema } from '../auth/auth.validation.js';

const createManagerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  phone: z.string().optional(),
  branch_id: z.string().uuid().optional().nullable().or(z.literal('')),
});

const deliveryPricingSchema = z.object({
  per_km_rate: z.coerce.number().min(0, 'Per-km rate cannot be negative'),
  base_fee: z.coerce.number().min(0).optional().default(0),
  min_fee: z.coerce.number().min(0).optional().default(0),
});

const router = Router();

router.use(authenticate, authorize('ADMIN'));

router.get('/dashboard', adminController.getStats);
router.get('/orders', adminController.getOrders);
router.patch('/orders/:id/status', adminController.updateOrderStatus);
router.get('/staff', adminController.getStaff);
router.post('/staff', validate(registerSchema), adminController.createStaff);
router.get('/managers', adminController.getManagers);
router.post('/managers', validate(createManagerSchema), adminController.createManager);
router.get('/shops', adminController.getShopRequests);
router.patch('/shops/:id/approve', adminController.approveShop);
router.patch('/shops/:id/reject', adminController.rejectShop);
router.patch('/shops/:id/toggle-active', adminController.toggleShopActive);
router.patch('/shops/:id/branch', adminController.assignShopBranch);
router.get('/delivery-pricing', adminController.getDeliveryPricing);
router.patch('/delivery-pricing', validate(deliveryPricingSchema), adminController.updateDeliveryPricing);

export default router;
