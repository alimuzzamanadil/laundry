import { Router } from 'express';
import { branchesController } from './branches.controller.js';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { authorize } from '../../shared/middleware/authorize.js';
import { validate } from '../../shared/middleware/validate.js';
import { createBranchSchema, updateBranchSchema, assignManagerSchema } from './branches.validation.js';
import { USER_ROLES } from '../../shared/constants/orderStatus.js';

const router = Router();

// Public/customer coverage check by pickup coordinates
router.get('/coverage', branchesController.checkCoverage);

router.use(authenticate);

router.get('/', authorize(USER_ROLES.ADMIN, USER_ROLES.BRANCH_MANAGER), branchesController.list);
router.get('/:id', authorize(USER_ROLES.ADMIN, USER_ROLES.BRANCH_MANAGER), branchesController.getById);
router.post('/', authorize(USER_ROLES.ADMIN), validate(createBranchSchema), branchesController.create);
router.patch('/:id', authorize(USER_ROLES.ADMIN), validate(updateBranchSchema), branchesController.update);
router.patch('/:id/manager', authorize(USER_ROLES.ADMIN), validate(assignManagerSchema), branchesController.assignManager);

export default router;
