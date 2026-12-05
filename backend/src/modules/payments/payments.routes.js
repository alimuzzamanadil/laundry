import { Router } from 'express';
import { paymentsController } from './payments.controller.js';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { authorize } from '../../shared/middleware/authorize.js';
import { requireBranchScope } from '../../shared/middleware/scope.js';
import { validate } from '../../shared/middleware/validate.js';
import { verifyHandoverSchema } from './payments.validation.js';
import { USER_ROLES } from '../../shared/constants/orderStatus.js';

const router = Router();
router.use(authenticate);

router.get('/my-collections', authorize(USER_ROLES.STAFF), paymentsController.getMyCollections);
router.get('/handovers', authorize(USER_ROLES.ADMIN, USER_ROLES.BRANCH_MANAGER), requireBranchScope, paymentsController.listHandovers);
router.post('/handovers/:id/verify', authorize(USER_ROLES.ADMIN, USER_ROLES.BRANCH_MANAGER), requireBranchScope, validate(verifyHandoverSchema), paymentsController.verifyHandover);

export default router;
