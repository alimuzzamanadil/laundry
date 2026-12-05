import { Router } from 'express';
import { shopCollectionController } from './shopCollection.controller.js';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { authorize } from '../../shared/middleware/authorize.js';
import { requireBranchScope } from '../../shared/middleware/scope.js';
import { validate } from '../../shared/middleware/validate.js';
import {
  createCollectionAssignmentSchema,
  updateCollectionItemSchema,
  verifyCollectionReceiptSchema,
} from './shopCollection.validation.js';
import { USER_ROLES } from '../../shared/constants/orderStatus.js';

const router = Router();
router.use(authenticate);

// Delivery Staff routes
router.get('/my-tasks', authorize(USER_ROLES.STAFF), shopCollectionController.getMyTasks);
router.patch('/items/:itemId', authorize(USER_ROLES.STAFF), validate(updateCollectionItemSchema), shopCollectionController.updateItemStatus);
router.post('/assignments/:id/return-to-branch', authorize(USER_ROLES.STAFF), shopCollectionController.returnToBranch);

// Branch Manager & Admin routes
router.get('/ready', authorize(USER_ROLES.ADMIN, USER_ROLES.BRANCH_MANAGER), requireBranchScope, shopCollectionController.getReady);
router.get('/assignments', authorize(USER_ROLES.ADMIN, USER_ROLES.BRANCH_MANAGER), requireBranchScope, shopCollectionController.getAssignments);
router.post('/assignments', authorize(USER_ROLES.ADMIN, USER_ROLES.BRANCH_MANAGER), requireBranchScope, validate(createCollectionAssignmentSchema), shopCollectionController.createAssignment);
router.post('/verify-receipt', authorize(USER_ROLES.ADMIN, USER_ROLES.BRANCH_MANAGER), requireBranchScope, validate(verifyCollectionReceiptSchema), shopCollectionController.verifyReceipt);

export default router;
