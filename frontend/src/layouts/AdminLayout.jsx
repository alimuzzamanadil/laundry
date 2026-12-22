import React from 'react';
import { DashboardSidebarLayout } from './DashboardSidebarLayout';

const ADMIN_NAV_LINKS = [
  { label: 'Dashboard', path: '/admin' },
  { label: 'Branches & Map', path: '/admin/branches' },
  { label: 'Manage Orders', path: '/admin/orders' },
  { label: 'Shop Requests', path: '/admin/shops' },
  { label: 'View Customer Portal', path: '/' },
];

export const AdminLayout = () => (
  <DashboardSidebarLayout
    brandIcon="🧺"
    brandTitle="Admin Control"
    brandSubtitle="Laundry Operations Suite"
    workspaceTitle="System Admin Workspace"
    roleLabel="Administrator"
    navLinks={ADMIN_NAV_LINKS}
  />
);
