import { Router } from 'express';
import { reportsController } from './reports.controller.js';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { authorize } from '../../shared/middleware/authorize.js';
import { requireBranchScope } from '../../shared/middleware/scope.js';
import { USER_ROLES } from '../../shared/constants/orderStatus.js';

const router = Router();
router.use(authenticate);

router.get('/overview', authorize(USER_ROLES.ADMIN), reportsController.overview);
router.get('/branch', authorize(USER_ROLES.ADMIN, USER_ROLES.BRANCH_MANAGER), requireBranchScope, reportsController.branch);
router.get('/shop', authorize(USER_ROLES.SHOP_OWNER), reportsController.shop);

export default router;
