import { Router } from 'express';
import { damageReportsController } from './damageReports.controller.js';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { authorize } from '../../shared/middleware/authorize.js';
import { requireBranchScope } from '../../shared/middleware/scope.js';
import { validate } from '../../shared/middleware/validate.js';
import {
  createDamageReportSchema,
  respondDamageReportSchema,
  verifyDamageReportSchema,
} from './damageReports.validation.js';
import { USER_ROLES } from '../../shared/constants/orderStatus.js';

const router = Router();
router.use(authenticate);

// Customer routes
router.post('/', authorize(USER_ROLES.CUSTOMER), validate(createDamageReportSchema), damageReportsController.create);
router.get('/my-reports', authorize(USER_ROLES.CUSTOMER), damageReportsController.getMyReports);
router.patch('/:id/verify', authorize(USER_ROLES.CUSTOMER), validate(verifyDamageReportSchema), damageReportsController.verify);

// Branch Manager & Admin routes
router.get('/', authorize(USER_ROLES.ADMIN, USER_ROLES.BRANCH_MANAGER), requireBranchScope, damageReportsController.listBranchReports);
router.patch('/:id/respond', authorize(USER_ROLES.ADMIN, USER_ROLES.BRANCH_MANAGER), requireBranchScope, validate(respondDamageReportSchema), damageReportsController.respond);

export default router;
