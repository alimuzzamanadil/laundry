import { shopsRepository } from './shops.repository.js';
import { branchesService } from '../branches/branches.service.js';
import { AppError } from '../../shared/utils/AppError.js';
import { USER_ROLES } from '../../shared/constants/orderStatus.js';

export const shopsService = {
  async listShops(filters) {
    return shopsRepository.findAll(filters);
  },

  async getShopDetails(shopId) {
    const shop = await shopsRepository.findById(shopId);
    if (!shop) {
      throw new AppError('Shop not found', 404);
    }
    return shop;
  },

  async registerShop(ownerId, role, data) {
    if (role === USER_ROLES.ADMIN) {
      throw new AppError('Admins cannot register shops directly. Shop owners must submit a registration request.', 403);
    }

    const existing = await shopsRepository.findByOwnerId(ownerId);
    if (existing && (existing.status === 'PENDING' || existing.status === 'APPROVED')) {
      throw new AppError(`You already have a ${existing.status.toLowerCase()} shop registration.`, 409);
    }

    let autoBranchId = null;
    if (data.latitude != null && data.longitude != null) {
      const matchedBranch = await branchesService.findBranchForCoordinates(data.latitude, data.longitude);
      autoBranchId = matchedBranch?.id || null;
    }

    return shopsRepository.createWithServices({
      ownerId,
      branchId: autoBranchId,
      name: data.name,
      tagline: data.tagline,
      description: data.description,
      location: data.location,
      area: data.area,
      phone: data.phone,
      hours: data.hours,
      turnaround: data.turnaround,
      deliveryFee: data.delivery_fee,
      latitude: data.latitude ?? null,
      longitude: data.longitude ?? null,
      services: data.services || [],
      newServices: data.new_services || [],
    });
  },

  async getMyShop(ownerId) {
    return shopsRepository.findByOwnerId(ownerId);
  },

  async updateMyShop(ownerId, data) {
    const shop = await shopsRepository.findByOwnerId(ownerId);
    if (!shop || shop.status !== 'APPROVED') {
      throw new AppError('Approved shop not found for this account.', 403);
    }
    await shopsRepository.updateShopProfile(shop.id, data);
    return shopsRepository.findByOwnerId(ownerId);
  },

  async upsertMyShopService(ownerId, data) {
    const shop = await shopsRepository.findByOwnerId(ownerId);
    if (!shop || shop.status !== 'APPROVED') {
      throw new AppError('Approved shop not found for this account.', 403);
    }
    if (!data.service_id && !data.name) {
      throw new AppError('Provide either an existing service_id or a new service name.', 400);
    }
    await shopsRepository.upsertShopService(shop.id, data);
    return shopsRepository.findByOwnerId(ownerId);
  },

  async removeMyShopService(ownerId, serviceId) {
    const shop = await shopsRepository.findByOwnerId(ownerId);
    if (!shop || shop.status !== 'APPROVED') {
      throw new AppError('Approved shop not found for this account.', 403);
    }
    const removed = await shopsRepository.deactivateShopService(shop.id, serviceId);
    if (!removed) {
      throw new AppError('Service not found in your shop.', 404);
    }
    return shopsRepository.findByOwnerId(ownerId);
  },

  async getMyShopOrders(ownerId) {
    const shop = await shopsRepository.findByOwnerId(ownerId);
    if (!shop || shop.status !== 'APPROVED') {
      throw new AppError('Approved shop not found for this account.', 403);
    }
    return shopsRepository.findOrdersByShopId(shop.id);
  },

  async updateMyShopOrderStatus(ownerId, orderId, status, notes) {
    const shop = await shopsRepository.findByOwnerId(ownerId);
    if (!shop || shop.status !== 'APPROVED') {
      throw new AppError('Approved shop not found for this account.', 403);
    }
    const updated = await shopsRepository.updateShopOrderStatus(shop.id, orderId, status, notes, ownerId);
    if (!updated) {
      throw new AppError('Order not found for your shop.', 404);
    }
    return updated;
  },
};
