import { apiClient } from '../../lib/apiClient';

export const shopsApi = {
  getShops: (params) => apiClient.get('/shops', { params }),
  getShopById: (id) => apiClient.get(`/shops/${id}`),
  registerShop: (payload) => apiClient.post('/shops', payload),
  getMyShop: () => apiClient.get('/shops/my-shop'),
  updateMyShop: (payload) => apiClient.patch('/shops/my-shop', payload),
  upsertMyShopService: (payload) => apiClient.post('/shops/my-shop/services', payload),
  removeMyShopService: (serviceId) => apiClient.delete(`/shops/my-shop/services/${serviceId}`),
  getMyShopOrders: (params) => apiClient.get('/shops/my-orders', { params }),
  updateMyShopOrderStatus: (orderId, payload) =>
    apiClient.patch(`/shops/my-orders/${orderId}/status`, payload),
  updateMyOrderNotes: (orderId, payload) =>
    apiClient.patch(`/shops/my-orders/${orderId}/notes`, payload),
  respondToHandover: (orderId, payload) =>
    apiClient.post(`/shop-processing/my-orders/${orderId}/respond`, payload),
  updateProcessingProgress: (orderId, payload) =>
    apiClient.patch(`/shop-processing/my-orders/${orderId}/progress`, payload),
  getShopReviews: (shopId) => apiClient.get(`/shops/${shopId}/reviews`),
  submitReview: (shopId, payload) => apiClient.post(`/shops/${shopId}/reviews`, payload),
  checkAvailability: (shopId, params) => apiClient.get(`/shops/${shopId}/availability`, { params }),

  // Scheduling, Availability, Capacity & Analytics
  getWeeklyHours: () => apiClient.get('/shops/my-shop/weekly-hours'),
  saveWeeklyHours: (shifts) => apiClient.put('/shops/my-shop/weekly-hours', { shifts }),
  listExceptions: () => apiClient.get('/shops/my-shop/exceptions'),
  createException: (payload) => apiClient.post('/shops/my-shop/exceptions', payload),
  deleteException: (id) => apiClient.delete(`/shops/my-shop/exceptions/${id}`),
  updateAcceptance: (payload) => apiClient.patch('/shops/my-shop/acceptance', payload),
  updateCapacity: (payload) => apiClient.patch('/shops/my-shop/capacity', payload),
  getCapacityStatus: () => apiClient.get('/shops/my-shop/capacity-status'),
  getAnalytics: () => apiClient.get('/shops/my-shop/analytics'),
};
