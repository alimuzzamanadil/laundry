import { Router } from 'express';
import { shopProcessingController } from './shopProcessing.controller.js';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { authorize } from '../../shared/middleware/authorize.js';
import { requireBranchScope } from '../../shared/middleware/scope.js';
import { validate } from '../../shared/middleware/validate.js';
import { handoverToShopSchema, shopRespondSchema, shopProgressSchema } from './shopProcessing.validation.js';
import { USER_ROLES } from '../../shared/constants/orderStatus.js';

const router = Router();
router.use(authenticate);

// Branch Manager & Admin routes
router.get('/at-branch', authorize(USER_ROLES.ADMIN, USER_ROLES.BRANCH_MANAGER), requireBranchScope, shopProcessingController.getAtBranch);
router.get('/monitor', authorize(USER_ROLES.ADMIN, USER_ROLES.BRANCH_MANAGER), requireBranchScope, shopProcessingController.getMonitor);
router.post('/handover', authorize(USER_ROLES.ADMIN, USER_ROLES.BRANCH_MANAGER), requireBranchScope, validate(handoverToShopSchema), shopProcessingController.handover);

// Shop Owner routes
router.post('/my-orders/:orderId/respond', authorize(USER_ROLES.SHOP_OWNER), validate(shopRespondSchema), shopProcessingController.respond);
router.patch('/my-orders/:orderId/progress', authorize(USER_ROLES.SHOP_OWNER), validate(shopProgressSchema), shopProcessingController.progress);

export default router;
