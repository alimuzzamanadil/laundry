import { apiClient } from '../../lib/apiClient';

export const shopsApi = {
  getShops: (params) => apiClient.get('/shops', { params }),
  getShopById: (id) => apiClient.get(`/shops/${id}`),
  registerShop: (payload) => apiClient.post('/shops', payload),
  getMyShop: () => apiClient.get('/shops/my-shop'),
  updateMyShop: (payload) => apiClient.patch('/shops/my-shop', payload),
  upsertMyShopService: (payload) => apiClient.post('/shops/my-shop/services', payload),
  removeMyShopService: (serviceId) => apiClient.delete(`/shops/my-shop/services/${serviceId}`),
  getMyShopOrders: () => apiClient.get('/shops/my-orders'),
  updateMyShopOrderStatus: (orderId, payload) =>
    apiClient.patch(`/shops/my-orders/${orderId}/status`, payload),
  respondToHandover: (orderId, payload) =>
    apiClient.post(`/shop-processing/my-orders/${orderId}/respond`, payload),
  updateProcessingProgress: (orderId, payload) =>
    apiClient.patch(`/shop-processing/my-orders/${orderId}/progress`, payload),
};
