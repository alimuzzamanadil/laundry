import { Router } from 'express';
import { deliveryController } from './delivery.controller.js';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { authorize } from '../../shared/middleware/authorize.js';
import { requireBranchScope } from '../../shared/middleware/scope.js';
import { validate } from '../../shared/middleware/validate.js';
import {
  assignDeliverySchema,
  updateDeliveryStatusSchema,
  createCustomerDeliveryAssignmentSchema,
  completeCustomerDeliverySchema,
  failCustomerDeliverySchema,
} from './delivery.validation.js';
import { USER_ROLES } from '../../shared/constants/orderStatus.js';

const router = Router();
router.use(authenticate);

// Multi-branch customer delivery endpoints
router.get('/ready', authorize(USER_ROLES.ADMIN, USER_ROLES.BRANCH_MANAGER), requireBranchScope, deliveryController.getReady);
router.get('/assignments', authorize(USER_ROLES.ADMIN, USER_ROLES.BRANCH_MANAGER), requireBranchScope, deliveryController.getAssignments);
router.post('/assignments', authorize(USER_ROLES.ADMIN, USER_ROLES.BRANCH_MANAGER), requireBranchScope, validate(createCustomerDeliveryAssignmentSchema), deliveryController.createAssignment);

router.get('/my-customer-deliveries', authorize(USER_ROLES.STAFF), deliveryController.getMyCustomerDeliveries);
router.patch('/items/:itemId/dispatch', authorize(USER_ROLES.STAFF), deliveryController.dispatchItem);
router.patch('/items/:itemId/complete', authorize(USER_ROLES.STAFF), validate(completeCustomerDeliverySchema), deliveryController.completeItem);
router.patch('/items/:itemId/fail', authorize(USER_ROLES.STAFF), validate(failCustomerDeliverySchema), deliveryController.failItem);

// Legacy endpoints preserved
router.post('/assign', authorize(USER_ROLES.ADMIN), validate(assignDeliverySchema), deliveryController.assign);
router.get('/my-tasks', authorize(USER_ROLES.STAFF, USER_ROLES.ADMIN), deliveryController.getMyTasks);
router.patch('/:id/status', authorize(USER_ROLES.STAFF, USER_ROLES.ADMIN), validate(updateDeliveryStatusSchema), deliveryController.updateStatus);

export default router;
