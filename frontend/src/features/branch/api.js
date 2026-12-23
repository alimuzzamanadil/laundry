import { apiClient } from '../../lib/apiClient';

export const branchApi = {
  // Staff management
  getStaff: () => apiClient.get('/branch-staff'),
  getUnassignedStaff: () => apiClient.get('/branch-staff/unassigned'),
  assignStaffToBranch: (id) => apiClient.post(`/branch-staff/${id}/assign`),
  unassignStaffFromBranch: (id) => apiClient.post(`/branch-staff/${id}/unassign`),
  createStaff: (payload) => apiClient.post('/branch-staff', payload),
  updateStaff: (id, payload) => apiClient.patch(`/branch-staff/${id}`, payload),

  // Pickup operations
  getPendingPickups: () => apiClient.get('/pickup/pending'),
  getPickupAssignments: () => apiClient.get('/pickup/assignments'),
  createPickupAssignment: (payload) => apiClient.post('/pickup/assignments', payload),
  verifyPickupReceipt: (payload) => apiClient.post('/pickup/verify-receipt', payload),

  // Shop distribution & collection
  getAtBranchOrders: () => apiClient.get('/shop-processing/at-branch'),
  getShopMonitor: () => apiClient.get('/shop-processing/monitor'),
  handoverToShops: (payload) => apiClient.post('/shop-processing/handover', payload),
  getReadyForCollection: () => apiClient.get('/shop-collection/ready'),
  getCollectionAssignments: () => apiClient.get('/shop-collection/assignments'),
  createCollectionAssignment: (payload) => apiClient.post('/shop-collection/assignments', payload),
  verifyCollectionReceipt: (payload) => apiClient.post('/shop-collection/verify-receipt', payload),

  // Final customer delivery & cash reconciliation
  getReadyDeliveries: () => apiClient.get('/delivery/ready'),
  getDeliveryAssignments: () => apiClient.get('/delivery/assignments'),
  createDeliveryAssignment: (payload) => apiClient.post('/delivery/assignments', payload),
  getCashHandovers: (params) => apiClient.get('/payments/handovers', { params }),
  verifyCashHandover: (id, payload) => apiClient.post(`/payments/handovers/${id}/verify`, payload),
  getBranchReport: () => apiClient.get('/reports/branch'),
  getMyBranches: () => apiClient.get('/branches'),
  getDamageReports: (params) => apiClient.get('/damage-reports', { params }),
  respondDamageReport: (id, payload) => apiClient.patch(`/damage-reports/${id}/respond`, payload),
};
