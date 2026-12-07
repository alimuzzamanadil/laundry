import { ordersRepository } from './orders.repository.js';
import { catalogRepository } from '../catalog/catalog.repository.js';
import { shopsRepository } from '../shops/shops.repository.js';
import { shopsService } from '../shops/shops.service.js';
import { branchesService } from '../branches/branches.service.js';
import { customersRepository } from '../customers/customers.repository.js';
import { adminService } from '../admin/admin.service.js';
import { calculateDistanceKm } from '../../shared/utils/geoUtils.js';
import { AppError } from '../../shared/utils/AppError.js';
import { ORDER_STATUS, USER_ROLES } from '../../shared/constants/orderStatus.js';

export const ordersService = {
  async getDeliveryQuote(shopId, pickupLat, pickupLng) {
    const shop = await shopsRepository.findById(shopId);
    if (!shop) throw new AppError('Selected laundry shop not found.', 404);

    const pricing = await adminService.getDeliveryPricing();
    const perKmRate = Number(pricing.per_km_rate ?? 1.5);
    const baseFee = Number(pricing.base_fee ?? 0);
    const minFee = Number(pricing.min_fee ?? 0);

    const lat = Number(pickupLat);
    const lng = Number(pickupLng);
    const hasShopCoords = shop.latitude != null && shop.longitude != null;

    if (!hasShopCoords || Number.isNaN(lat) || Number.isNaN(lng)) {
      const fallbackFee = Number(Math.max(minFee, baseFee).toFixed(2));
      return {
        distance_km: null,
        per_km_rate: perKmRate,
        base_fee: baseFee,
        min_fee: minFee,
        delivery_fee: fallbackFee,
        shop_has_coordinates: false,
      };
    }

    const distanceKm = calculateDistanceKm(shop.latitude, shop.longitude, lat, lng);
    const rawFee = baseFee + distanceKm * perKmRate;
    const deliveryFee = Number(Math.max(minFee, rawFee).toFixed(2));

    return {
      distance_km: distanceKm,
      per_km_rate: perKmRate,
      base_fee: baseFee,
      min_fee: minFee,
      delivery_fee: deliveryFee,
      shop_has_coordinates: true,
    };
  },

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
      delivery_date,
      notes,
      items,
    } = data;

    // 1. Validate single selected laundry shop
    const shop = await shopsRepository.findById(shop_id);
    if (!shop) {
      throw new AppError('Selected laundry shop is unavailable or inactive.', 400);
    }

    // 1b. Validate pickup & requested delivery date availability on backend
    const todayStr = new Date().toISOString().slice(0, 10);
    if (String(pickup_date).slice(0, 10) < todayStr) {
      throw new AppError('Pickup date cannot be in the past.', 400);
    }
    if (delivery_date) {
      const availability = await shopsService.checkDeliveryAvailability(shop_id, pickup_date, delivery_date, items);
      if (!availability.available) {
        throw new AppError(availability.reason, 400);
      }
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

    // 4. Resolve distance-based system delivery fee + item pricing from the selected shop
    const quote = await this.getDeliveryQuote(shop.id, resolvedLat, resolvedLng);
    let totalAmount = quote.delivery_fee;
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
      pickupDate: pickup_date.length === 10 ? `${pickup_date}T10:00:00Z` : pickup_date,
      deliveryDate: delivery_date ? (delivery_date.length === 10 ? `${delivery_date}T16:00:00Z` : delivery_date) : null,
      distanceKm: quote.distance_km,
      deliveryFee: quote.delivery_fee,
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
