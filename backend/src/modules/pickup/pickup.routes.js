import { Router } from 'express';
import { pickupController } from './pickup.controller.js';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { authorize } from '../../shared/middleware/authorize.js';
import { requireBranchScope } from '../../shared/middleware/scope.js';
import { validate } from '../../shared/middleware/validate.js';
import {
  createPickupAssignmentSchema,
  updatePickupItemSchema,
  verifyPickupReceiptSchema,
} from './pickup.validation.js';
import { USER_ROLES } from '../../shared/constants/orderStatus.js';

const router = Router();
router.use(authenticate);

// Delivery Staff routes
router.get('/my-tasks', authorize(USER_ROLES.STAFF), pickupController.getMyTasks);
router.patch('/items/:itemId', authorize(USER_ROLES.STAFF), validate(updatePickupItemSchema), pickupController.updateItemStatus);
router.post('/assignments/:id/return-to-branch', authorize(USER_ROLES.STAFF), pickupController.returnToBranch);

// Branch Manager & Admin routes
router.get('/pending', authorize(USER_ROLES.ADMIN, USER_ROLES.BRANCH_MANAGER), requireBranchScope, pickupController.getPending);
router.get('/assignments', authorize(USER_ROLES.ADMIN, USER_ROLES.BRANCH_MANAGER), requireBranchScope, pickupController.getAssignments);
router.post('/assignments', authorize(USER_ROLES.ADMIN, USER_ROLES.BRANCH_MANAGER), requireBranchScope, validate(createPickupAssignmentSchema), pickupController.createAssignment);
router.post('/verify-receipt', authorize(USER_ROLES.ADMIN, USER_ROLES.BRANCH_MANAGER), requireBranchScope, validate(verifyPickupReceiptSchema), pickupController.verifyReceipt);

export default router;
