import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { CustomerLayout } from '../layouts/CustomerLayout';
import { AdminLayout } from '../layouts/AdminLayout';
import { BranchLayout } from '../layouts/BranchLayout';
import { ProtectedRoute } from './ProtectedRoute';

// Feature Pages
import { LoginPage } from '../features/auth/pages/LoginPage';
import { RegisterPage } from '../features/auth/pages/RegisterPage';
import { ServicesPage } from '../features/catalog/pages/ServicesPage';
import { ServiceShopsPage } from '../features/shops/pages/ServiceShopsPage';
import { ShopDetailsPage } from '../features/shops/pages/ShopDetailsPage';
import { RegisterShopPage } from '../features/shops/pages/RegisterShopPage';
import { ShopDashboardPage } from '../features/shops/pages/ShopDashboardPage';
import { HomePage } from '../features/home/pages/HomePage';
import { PlaceOrderPage } from '../features/orders/pages/PlaceOrderPage';
import { OrderHistoryPage } from '../features/orders/pages/OrderHistoryPage';
import { OrderTrackingPage } from '../features/orders/pages/OrderTrackingPage';
import { DashboardPage } from '../features/admin/pages/DashboardPage';
import { ManageOrdersPage } from '../features/admin/pages/ManageOrdersPage';
import { ShopRequestsPage } from '../features/admin/pages/ShopRequestsPage';
import { ManageBranchesPage } from '../features/admin/pages/ManageBranchesPage';
import { BranchPickupsPage } from '../features/branch/pages/BranchPickupsPage';
import { BranchDetailsPage } from '../features/branch/pages/BranchDetailsPage';
import { BranchShopLogisticsPage } from '../features/branch/pages/BranchShopLogisticsPage';
import { BranchDeliveriesCashPage } from '../features/branch/pages/BranchDeliveriesCashPage';
import { BranchDamageReportsPage } from '../features/branch/pages/BranchDamageReportsPage';
import { BranchStaffPage } from '../features/branch/pages/BranchStaffPage';
import { DeliveryTasksPage } from '../features/delivery/pages/DeliveryTasksPage';

export const AppRoutes = () => {
  return (
    <Routes>
      {/* Public & Customer Routes */}
      <Route element={<CustomerLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/services" element={<ServicesPage />} />
        <Route path="/services/:serviceId/shops" element={<ServiceShopsPage />} />
        <Route path="/shops/:shopId" element={<ShopDetailsPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Authenticated Customer Routes */}
        <Route element={<ProtectedRoute allowedRoles={['CUSTOMER']} />}>
          <Route path="/orders" element={<OrderHistoryPage />} />
          <Route path="/orders/new" element={<PlaceOrderPage />} />
          <Route path="/orders/:id" element={<OrderTrackingPage />} />
        </Route>

        {/* Authenticated Delivery Staff Routes */}
        <Route element={<ProtectedRoute allowedRoles={['STAFF']} />}>
          <Route path="/delivery" element={<DeliveryTasksPage />} />
        </Route>

        {/* Shop Registration & Owner Dashboard Routes */}
        <Route element={<ProtectedRoute allowedRoles={['CUSTOMER', 'SHOP_OWNER']} />}>
          <Route path="/shops/register" element={<RegisterShopPage />} />
          <Route path="/shop-dashboard" element={<ShopDashboardPage />} />
        </Route>
      </Route>

      {/* Protected Branch Manager Routes */}
      <Route element={<ProtectedRoute allowedRoles={['BRANCH_MANAGER', 'ADMIN']} />}>
        <Route path="/branch" element={<BranchLayout />}>
          <Route index element={<BranchPickupsPage />} />
          <Route path="details" element={<BranchDetailsPage />} />
          <Route path="shops" element={<BranchShopLogisticsPage />} />
          <Route path="deliveries" element={<BranchDeliveriesCashPage />} />
          <Route path="damage-reports" element={<BranchDamageReportsPage />} />
          <Route path="staff" element={<BranchStaffPage />} />
        </Route>
      </Route>

      {/* Protected Admin Routes */}
      <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="branches" element={<ManageBranchesPage />} />
          <Route path="orders" element={<ManageOrdersPage />} />
          <Route path="shops" element={<ShopRequestsPage />} />
        </Route>
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};
