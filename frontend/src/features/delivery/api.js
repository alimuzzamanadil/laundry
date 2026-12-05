import { apiClient } from '../../lib/apiClient';

export const deliveryApi = {
  getMyTasks: () => apiClient.get('/delivery/my-tasks'),
  updateTaskStatus: (id, payload) => apiClient.patch(`/delivery/${id}/status`, payload),
  getMyPickupAssignments: () => apiClient.get('/pickup/my-tasks'),
  updatePickupItem: (itemId, payload) => apiClient.patch(`/pickup/items/${itemId}`, payload),
  returnPickupAssignmentToBranch: (assignmentId) =>
    apiClient.post(`/pickup/assignments/${assignmentId}/return-to-branch`),
  getMyCollectionAssignments: () => apiClient.get('/shop-collection/my-tasks'),
  updateCollectionItem: (itemId, payload) => apiClient.patch(`/shop-collection/items/${itemId}`, payload),
  returnCollectionAssignmentToBranch: (assignmentId) =>
    apiClient.post(`/shop-collection/assignments/${assignmentId}/return-to-branch`),
  getMyCustomerDeliveries: () => apiClient.get('/delivery/my-customer-deliveries'),
  dispatchCustomerDelivery: (itemId) => apiClient.patch(`/delivery/items/${itemId}/dispatch`),
  completeCustomerDelivery: (itemId, payload) => apiClient.patch(`/delivery/items/${itemId}/complete`, payload),
  failCustomerDelivery: (itemId, payload) => apiClient.patch(`/delivery/items/${itemId}/fail`, payload),
  getMyCollections: () => apiClient.get('/payments/my-collections'),
};
