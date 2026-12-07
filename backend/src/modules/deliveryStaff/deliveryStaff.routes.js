import { Router } from 'express';
import { deliveryStaffController } from './deliveryStaff.controller.js';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { authorize } from '../../shared/middleware/authorize.js';
import { requireBranchScope } from '../../shared/middleware/scope.js';
import { validate } from '../../shared/middleware/validate.js';
import { createBranchStaffSchema, updateBranchStaffSchema } from './deliveryStaff.validation.js';
import { USER_ROLES } from '../../shared/constants/orderStatus.js';

const router = Router();

router.use(authenticate, authorize(USER_ROLES.ADMIN, USER_ROLES.BRANCH_MANAGER), requireBranchScope);

router.get('/', deliveryStaffController.list);
router.get('/unassigned', deliveryStaffController.listUnassigned);
router.post('/', validate(createBranchStaffSchema), deliveryStaffController.create);
router.post('/:id/assign', deliveryStaffController.assignToBranch);
router.post('/:id/unassign', deliveryStaffController.unassignFromBranch);
router.patch('/:id', validate(updateBranchStaffSchema), deliveryStaffController.update);

export default router;
