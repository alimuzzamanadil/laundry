import { Router } from 'express';
import authRoutes from './modules/auth/index.js';
import catalogRoutes from './modules/catalog/index.js';
import ordersRoutes from './modules/orders/index.js';
import deliveryRoutes from './modules/delivery/index.js';
import adminRoutes from './modules/admin/index.js';
import shopsRoutes from './modules/shops/index.js';
import auditLogsRoutes from './modules/auditLogs/index.js';
import branchesRoutes from './modules/branches/index.js';
import customersRoutes from './modules/customers/index.js';
import deliveryStaffRoutes from './modules/deliveryStaff/index.js';
import pickupRoutes from './modules/pickup/index.js';
import shopProcessingRoutes from './modules/shopProcessing/index.js';
import shopCollectionRoutes from './modules/shopCollection/index.js';
import paymentsRoutes from './modules/payments/index.js';
import notificationsRoutes from './modules/notifications/index.js';
import reportsRoutes from './modules/reports/index.js';
import damageReportsRoutes from './modules/damageReports/index.js';

const router = Router();

router.get('/health', (req, res) => {
  res.status(200).json({ status: 'healthy', timestamp: new Date().toISOString() });
});

router.use('/auth', authRoutes);
router.use('/catalog', catalogRoutes);
router.use('/orders', ordersRoutes);
router.use('/delivery', deliveryRoutes);
router.use('/admin', adminRoutes);
router.use('/shops', shopsRoutes);
router.use('/audit-logs', auditLogsRoutes);
router.use('/branches', branchesRoutes);
router.use('/customers', customersRoutes);
router.use('/branch-staff', deliveryStaffRoutes);
router.use('/pickup', pickupRoutes);
router.use('/shop-processing', shopProcessingRoutes);
router.use('/shop-collection', shopCollectionRoutes);
router.use('/payments', paymentsRoutes);
router.use('/notifications', notificationsRoutes);
router.use('/reports', reportsRoutes);
router.use('/damage-reports', damageReportsRoutes);

export default router;
