import { Router } from 'express';
import { auditLogsController } from './auditLogs.controller.js';
import { authenticate } from '../../shared/middleware/authenticate.js';
import { authorize } from '../../shared/middleware/authorize.js';
import { USER_ROLES } from '../../shared/constants/orderStatus.js';

const router = Router();

router.get(
  '/',
  authenticate,
  authorize(USER_ROLES.ADMIN, USER_ROLES.BRANCH_MANAGER),
  auditLogsController.list
);

export default router;
