import { Router } from 'express';
import { notificationsController } from './notifications.controller.js';
import { authenticate } from '../../shared/middleware/authenticate.js';

const router = Router();
router.use(authenticate);

router.get('/', notificationsController.list);
router.patch('/read-all', notificationsController.markAllRead);
router.patch('/:id/read', notificationsController.markRead);

export default router;
