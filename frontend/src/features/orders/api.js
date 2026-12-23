import { apiClient } from '../../lib/apiClient';

export const ordersApi = {
  createOrder: (payload) => apiClient.post('/orders', payload),
  getMyOrders: () => apiClient.get('/orders/my-orders'),
  getOrderById: (id) => apiClient.get(`/orders/${id}`),
  cancelOrder: (id) => apiClient.patch(`/orders/${id}/cancel`),
  getAddresses: () => apiClient.get('/customers/addresses'),
  createAddress: (payload) => apiClient.post('/customers/addresses', payload),
  deleteAddress: (id) => apiClient.delete(`/customers/addresses/${id}`),
  checkBranchCoverage: (lat, lng) => apiClient.get('/branches/coverage', { params: { lat, lng } }),
  getDeliveryQuote: (params) => apiClient.get('/orders/delivery-quote', { params }),
  reportDamage: (payload) => apiClient.post('/damage-reports', payload),
  verifyDamageReport: (id, payload) => apiClient.patch(`/damage-reports/${id}/verify`, payload),
};
