import { Router } from 'express';
import { shopsController } from './shops.controller.js';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { validate } from '../../shared/middleware/validate.js';
import { registerShopSchema, updateMyShopSchema, upsertShopServiceSchema } from './shops.validation.js';
import { updateStatusSchema } from '../orders/orders.validation.js';

const router = Router();

router.get('/', shopsController.getAll);
router.get('/my-shop', authenticate, shopsController.getMyShop);
router.patch('/my-shop', authenticate, validate(updateMyShopSchema), shopsController.updateMyShop);
router.post('/my-shop/services', authenticate, validate(upsertShopServiceSchema), shopsController.upsertMyShopService);
router.delete('/my-shop/services/:serviceId', authenticate, shopsController.removeMyShopService);
router.get('/my-orders', authenticate, shopsController.getMyOrders);
router.patch('/my-orders/:orderId/status', authenticate, validate(updateStatusSchema), shopsController.updateMyOrderStatus);
router.get('/:id', shopsController.getById);
router.post('/', authenticate, validate(registerShopSchema), shopsController.register);

export default router;
