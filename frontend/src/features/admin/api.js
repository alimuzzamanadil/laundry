import { apiClient } from '../../lib/apiClient';

export const adminApi = {
  getDashboardStats: () => apiClient.get('/admin/dashboard'),
  getPlatformReport: () => apiClient.get('/reports/overview'),
  getAllOrders: (params) => apiClient.get('/admin/orders', { params }),
  updateOrderStatus: (id, payload) => apiClient.patch(`/admin/orders/${id}/status`, payload),
  getStaff: () => apiClient.get('/admin/staff'),
  createStaff: (payload) => apiClient.post('/admin/staff', payload),
  assignDelivery: (payload) => apiClient.post('/delivery/assign', payload),
  getShopRequests: (params) => apiClient.get('/admin/shops', { params }),
  approveShop: (id) => apiClient.patch(`/admin/shops/${id}/approve`),
  rejectShop: (id, reason) => apiClient.patch(`/admin/shops/${id}/reject`, { reason }),
  toggleShopActive: (id) => apiClient.patch(`/admin/shops/${id}/toggle-active`),
  assignShopBranch: (id, branchId) => apiClient.patch(`/admin/shops/${id}/branch`, { branch_id: branchId }),
  getManagers: () => apiClient.get('/admin/managers'),
  createManager: (payload) => apiClient.post('/admin/managers', payload),
  getBranches: (params) => apiClient.get('/branches', { params }),
  createBranch: (payload) => apiClient.post('/branches', payload),
  updateBranch: (id, payload) => apiClient.patch(`/branches/${id}`, payload),
  assignBranchManager: (id, managerId) => apiClient.patch(`/branches/${id}/manager`, { manager_id: managerId }),
  getDeliveryPricing: () => apiClient.get('/admin/delivery-pricing'),
  updateDeliveryPricing: (payload) => apiClient.patch('/admin/delivery-pricing', payload),
};
