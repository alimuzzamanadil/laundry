import { ordersRepository } from './orders.repository.js';
import { catalogRepository } from '../catalog/catalog.repository.js';
import { shopsRepository } from '../shops/shops.repository.js';
import { branchesService } from '../branches/branches.service.js';
import { customersRepository } from '../customers/customers.repository.js';
import { AppError } from '../../shared/utils/AppError.js';
import { ORDER_STATUS, USER_ROLES } from '../../shared/constants/orderStatus.js';

export const ordersService = {
  async placeOrder(userId, data) {
    const {
      shop_id,
      pickup_address_id,
      pickup_address,
      delivery_address,
      pickup_lat,
      pickup_lng,
      delivery_lat,
      delivery_lng,
      pickup_date,
      notes,
      items,
    } = data;

    // 1. Validate single selected laundry shop
    const shop = await shopsRepository.findById(shop_id);
    if (!shop) {
      throw new AppError('Selected laundry shop is unavailable or inactive.', 400);
    }

    // 2. Resolve pickup coordinates (from saved address if provided, else payload)
    let resolvedLat = pickup_lat;
    let resolvedLng = pickup_lng;
    let resolvedPickupAddress = pickup_address;

    if (pickup_address_id) {
      const savedAddr = await customersRepository.findAddressById(pickup_address_id, userId);
      if (!savedAddr) {
        throw new AppError('Saved pickup address not found.', 404);
      }
      resolvedLat = Number(savedAddr.latitude);
      resolvedLng = Number(savedAddr.longitude);
      resolvedPickupAddress = savedAddr.address_line;
    }

    // 3. Automatic branch assignment from pickup location polygon
    const branch = await branchesService.findBranchForCoordinates(resolvedLat, resolvedLng);
    if (!branch) {
      throw new AppError(
        'Service is not available at this pickup location. No active branch covers these coordinates.',
        400
      );
    }

    // 4. Resolve item pricing from the selected shop
    let totalAmount = Number(shop.delivery_fee || 0);
    const resolvedItems = [];

    for (const item of items) {
      const service = await catalogRepository.getById(item.service_id);
      if (!service || !service.is_active) {
        throw new AppError(`Service ${item.service_id} is unavailable.`, 400);
      }

      const shopService = await shopsRepository.findServicePrice(shop_id, item.service_id);
      if (!shopService) {
        throw new AppError(`Service "${service.name}" is not offered by ${shop.name}.`, 400);
      }

      const unitPrice = parseFloat(shopService.price);
      const subtotal = unitPrice * item.quantity;
      totalAmount += subtotal;

      resolvedItems.push({
        service_id: service.id,
        quantity: item.quantity,
        unit_price: unitPrice,
        subtotal,
      });
    }

    return ordersRepository.createWithItems({
      userId,
      shopId: shop.id,
      branchId: branch.id,
      branchManagerId: branch.manager_id || null,
      pickupAddressId: pickup_address_id || null,
      pickupAddress: resolvedPickupAddress,
      deliveryAddress: delivery_address || resolvedPickupAddress,
      pickupLat: resolvedLat,
      pickupLng: resolvedLng,
      deliveryLat: delivery_lat ?? resolvedLat,
      deliveryLng: delivery_lng ?? resolvedLng,
      pickupDate: pickup_date,
      notes,
      items: resolvedItems,
      totalAmount,
    });
  },

  async getUserOrders(userId) {
    return ordersRepository.findByUserId(userId);
  },

  async getOrderDetails(orderId, user) {
    const order = await ordersRepository.findById(orderId);
    if (!order) throw new AppError('Order not found', 404);

    if (user.role === USER_ROLES.CUSTOMER && order.user_id !== user.id) {
      throw new AppError('Access denied for this order.', 403);
    }
    if ((user.role === USER_ROLES.BRANCH_MANAGER || user.role === USER_ROLES.STAFF) && order.branch_id !== user.branch_id) {
      throw new AppError('Access denied: Order belongs to another branch.', 403);
    }
    if (user.role === USER_ROLES.SHOP_OWNER) {
      const shop = await shopsRepository.findByOwnerId(user.id);
      if (!shop || order.shop_id !== shop.id) {
        throw new AppError('Access denied: Order belongs to another shop.', 403);
      }
    }
    return order;
  },

  async cancelOrder(orderId, user) {
    const order = await ordersRepository.findById(orderId);
    if (!order) throw new AppError('Order not found', 404);

    if (user.role === USER_ROLES.CUSTOMER && order.user_id !== user.id) {
      throw new AppError('Access denied.', 403);
    }
    if (user.role === USER_ROLES.BRANCH_MANAGER && order.branch_id !== user.branch_id) {
      throw new AppError('Access denied: Order belongs to another branch.', 403);
    }
    if (![ORDER_STATUS.PLACED, ORDER_STATUS.PENDING_PICKUP].includes(order.status)) {
      throw new AppError('Orders can only be cancelled before pickup is assigned.', 400);
    }

    return ordersRepository.updateStatus(orderId, ORDER_STATUS.CANCELLED, 'Cancelled by user', user.id);
  },
};
