import React from 'react';
import { DashboardSidebarLayout } from './DashboardSidebarLayout';

const BRANCH_NAV_LINKS = [
  { label: 'Branch Details', path: '/branch/details' },
  { label: 'Pickup Operations', path: '/branch' },
  { label: 'Shop Logistics', path: '/branch/shops' },
  { label: 'Deliveries & Cash', path: '/branch/deliveries' },
  { label: 'Damage & Refunds', path: '/branch/damage-reports' },
  { label: 'Delivery Staff', path: '/branch/staff' },
  { label: 'Customer Portal', path: '/' },
];

export const BranchLayout = () => (
  <DashboardSidebarLayout
    brandIcon="🏢"
    brandTitle="Branch Hub"
    brandSubtitle="Branch Logistics Control"
    workspaceTitle="Branch Manager Workspace"
    roleLabel="Branch Manager"
    navLinks={BRANCH_NAV_LINKS}
  />
);
