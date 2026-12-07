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

  async listShopReviews(shopId) {
    return shopsRepository.findReviewsByShopId(shopId);
  },

  async submitReview(shopId, userId, { order_id, rating, comment }) {
    const { query } = await import('../../config/db.js');
    const ordRes = await query(
      `SELECT id, user_id, shop_id, status FROM orders WHERE id = $1`,
      [order_id]
    );
    const order = ordRes.rows[0];
    if (!order) throw new AppError('Order not found.', 404);
    if (order.user_id !== userId) {
      throw new AppError('You can only review your own orders.', 403);
    }
    if (order.shop_id !== shopId) {
      throw new AppError('Order does not belong to this laundry shop.', 400);
    }
    if (order.status !== 'DELIVERED') {
      throw new AppError('You can submit a review after the order is DELIVERED.', 400);
    }

    const existing = await query(`SELECT id FROM shop_reviews WHERE order_id = $1`, [order_id]);
    if (existing.rows[0]) {
      throw new AppError('You have already reviewed this order.', 409);
    }

    return shopsRepository.createReview({ shopId, userId, orderId: order_id, rating, comment });
  },

  async updateMyShop(ownerId, data) {
    const shop = await shopsRepository.findByOwnerId(ownerId);
    if (!shop || shop.status !== 'APPROVED') {
      throw new AppError('Approved shop not found for this account.', 403);
    }
    await shopsRepository.updateShopProfile(shop.id, data);
    return shopsRepository.findByOwnerId(ownerId);
  },

  async listShopReviews(shopId) {
    return shopsRepository.findReviewsByShopId(shopId);
  },

  async submitReview(shopId, userId, { order_id, rating, comment }) {
    const { query } = await import('../../config/db.js');
    const ordRes = await query(
      `SELECT id, user_id, shop_id, status FROM orders WHERE id = $1`,
      [order_id]
    );
    const order = ordRes.rows[0];
    if (!order) throw new AppError('Order not found.', 404);
    if (order.user_id !== userId) {
      throw new AppError('You can only review your own orders.', 403);
    }
    if (order.shop_id !== shopId) {
      throw new AppError('Order does not belong to this laundry shop.', 400);
    }
    if (order.status !== 'DELIVERED') {
      throw new AppError('You can submit a review after the order is DELIVERED.', 400);
    }

    const existing = await query(`SELECT id FROM shop_reviews WHERE order_id = $1`, [order_id]);
    if (existing.rows[0]) {
      throw new AppError('You have already reviewed this order.', 409);
    }

    return shopsRepository.createReview({ shopId, userId, orderId: order_id, rating, comment });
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

  async listShopReviews(shopId) {
    return shopsRepository.findReviewsByShopId(shopId);
  },

  async submitReview(shopId, userId, { order_id, rating, comment }) {
    const { query } = await import('../../config/db.js');
    const ordRes = await query(
      `SELECT id, user_id, shop_id, status FROM orders WHERE id = $1`,
      [order_id]
    );
    const order = ordRes.rows[0];
    if (!order) throw new AppError('Order not found.', 404);
    if (order.user_id !== userId) {
      throw new AppError('You can only review your own orders.', 403);
    }
    if (order.shop_id !== shopId) {
      throw new AppError('Order does not belong to this laundry shop.', 400);
    }
    if (order.status !== 'DELIVERED') {
      throw new AppError('You can submit a review after the order is DELIVERED.', 400);
    }

    const existing = await query(`SELECT id FROM shop_reviews WHERE order_id = $1`, [order_id]);
    if (existing.rows[0]) {
      throw new AppError('You have already reviewed this order.', 409);
    }

    return shopsRepository.createReview({ shopId, userId, orderId: order_id, rating, comment });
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

  async listShopReviews(shopId) {
    return shopsRepository.findReviewsByShopId(shopId);
  },

  async submitReview(shopId, userId, { order_id, rating, comment }) {
    const { query } = await import('../../config/db.js');
    const ordRes = await query(
      `SELECT id, user_id, shop_id, status FROM orders WHERE id = $1`,
      [order_id]
    );
    const order = ordRes.rows[0];
    if (!order) throw new AppError('Order not found.', 404);
    if (order.user_id !== userId) {
      throw new AppError('You can only review your own orders.', 403);
    }
    if (order.shop_id !== shopId) {
      throw new AppError('Order does not belong to this laundry shop.', 400);
    }
    if (order.status !== 'DELIVERED') {
      throw new AppError('You can submit a review after the order is DELIVERED.', 400);
    }

    const existing = await query(`SELECT id FROM shop_reviews WHERE order_id = $1`, [order_id]);
    if (existing.rows[0]) {
      throw new AppError('You have already reviewed this order.', 409);
    }

    return shopsRepository.createReview({ shopId, userId, orderId: order_id, rating, comment });
  },

  async getMyShopOrders(ownerId, filters = {}) {
    const shop = await shopsRepository.findByOwnerId(ownerId);
    if (!shop || shop.status !== 'APPROVED') {
      throw new AppError('Approved shop not found for this account.', 403);
    }
    return shopsRepository.findOrdersByShopId(shop.id, filters);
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

  _parseTurnaroundDays(turnaroundStr) {
    if (!turnaroundStr) return 1;
    const str = String(turnaroundStr).toLowerCase();
    const num = parseFloat(str);
    if (Number.isNaN(num) || num <= 0) return 1;
    if (str.includes('day')) return Math.ceil(num);
    return Math.max(1, Math.ceil(num / 24));
  },

  async checkDeliveryAvailability(shopId, pickupDateStr, deliveryDateStr, items = []) {
    const shop = await shopsRepository.findById(shopId);
    if (!shop) {
      return { available: false, reason: 'Selected laundry shop is currently unavailable or inactive.' };
    }

    // 1. Order acceptance & pause / vacation checks
    if (shop.accepting_orders === false) {
      return { available: false, reason: `${shop.name} has temporarily paused accepting new orders.` };
    }
    if (shop.pause_until && new Date(shop.pause_until) > new Date()) {
      return {
        available: false,
        reason: `${shop.name} is paused until ${new Date(shop.pause_until).toLocaleString('en-US', { timeZone: 'Asia/Dhaka' })}.`,
      };
    }

    const pickupDate = new Date(pickupDateStr);
    const deliveryDate = new Date(deliveryDateStr);
    if (Number.isNaN(pickupDate.getTime()) || Number.isNaN(deliveryDate.getTime())) {
      return { available: false, reason: 'Invalid pickup or delivery date.' };
    }

    // Use Asia/Dhaka business timezone for "today"
    const todayStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(new Date());
    const pickupDay = String(pickupDateStr).slice(0, 10);
    const deliveryDay = String(deliveryDateStr).slice(0, 10);

    if (pickupDay < todayStr) {
      return { available: false, reason: 'Pickup date cannot be in the past.' };
    }
    if (deliveryDay <= pickupDay) {
      return { available: false, reason: 'Delivery date must be after the pickup date.' };
    }

    if (shop.vacation_start && shop.vacation_end) {
      const vacStart = new Date(shop.vacation_start).toISOString().slice(0, 10);
      const vacEnd = new Date(shop.vacation_end).toISOString().slice(0, 10);
      if ((pickupDay >= vacStart && pickupDay <= vacEnd) || (deliveryDay >= vacStart && deliveryDay <= vacEnd)) {
        return {
          available: false,
          reason: `${shop.name} is on scheduled vacation from ${vacStart} to ${vacEnd}.`,
        };
      }
    }

    const { query } = await import('../../config/db.js');

    // 2. Weekly operating hours check (if configured)
    const pickupDow = new Date(`${pickupDay}T00:00:00Z`).getUTCDay();
    const deliveryDow = new Date(`${deliveryDay}T00:00:00Z`).getUTCDay();
    const hoursRes = await query(
      `SELECT day_of_week, is_enabled FROM shop_weekly_hours WHERE shop_id = $1`,
      [shopId]
    );
    if (hoursRes.rows.length > 0) {
      const pickupDayShifts = hoursRes.rows.filter((r) => r.day_of_week === pickupDow);
      if (pickupDayShifts.length > 0 && !pickupDayShifts.some((r) => r.is_enabled)) {
        return { available: false, reason: `${shop.name} is closed on the selected pickup weekday.` };
      }
      const deliveryDayShifts = hoursRes.rows.filter((r) => r.day_of_week === deliveryDow);
      if (deliveryDayShifts.length > 0 && !deliveryDayShifts.some((r) => r.is_enabled)) {
        return { available: false, reason: `${shop.name} is closed on the selected delivery weekday.` };
      }
    }

    // 3. Special availability exceptions check
    const excRes = await query(
      `SELECT * FROM shop_availability_exceptions
       WHERE shop_id = $1
         AND (
           ($2::date BETWEEN start_date AND end_date)
           OR ($3::date BETWEEN start_date AND end_date)
         )`,
      [shopId, pickupDay, deliveryDay]
    );

    let effectiveMaxDailyOrders = shop.max_daily_orders ?? 25;
    for (const exc of excRes.rows) {
      if (exc.exception_type === 'CLOSED') {
        return {
          available: false,
          reason: `${shop.name} is closed (${exc.start_date.toISOString().slice(0, 10)} to ${exc.end_date.toISOString().slice(0, 10)})${exc.reason ? `: ${exc.reason}` : ''}.`,
        };
      }
      if (exc.exception_type === 'NO_NEW_ORDERS' && pickupDay >= exc.start_date.toISOString().slice(0, 10) && pickupDay <= exc.end_date.toISOString().slice(0, 10)) {
        return {
          available: false,
          reason: `${shop.name} is not accepting new orders on ${pickupDay}${exc.reason ? `: ${exc.reason}` : ''}.`,
        };
      }
      if (exc.exception_type === 'NO_PROCESSING') {
        return {
          available: false,
          reason: `${shop.name} has paused laundry processing during that window${exc.reason ? `: ${exc.reason}` : ''}.`,
        };
      }
      if (exc.exception_type === 'REDUCED_CAPACITY' && exc.reduced_max_orders != null) {
        effectiveMaxDailyOrders = Math.min(effectiveMaxDailyOrders, exc.reduced_max_orders);
      }
    }

    // 4. Turnaround duration check (shop + per-service processing_hours)
    let requiredHours = this._parseTurnaroundDays(shop.turnaround) * 24;
    if (Array.isArray(items) && items.length > 0) {
      for (const item of items) {
        const srv = (shop.services || []).find((s) => s.service_id === item.service_id);
        if (srv) {
          if (srv.is_temporarily_unavailable) {
            return { available: false, reason: `Service "${srv.name}" is temporarily unavailable at ${shop.name}.` };
          }
          if (srv.min_quantity && Number(item.quantity) < Number(srv.min_quantity)) {
            return {
              available: false,
              reason: `Minimum quantity for "${srv.name}" is ${srv.min_quantity} ${srv.unit_type}.`,
            };
          }
          if (srv.processing_hours && srv.processing_hours > requiredHours) {
            requiredHours = srv.processing_hours;
          }
          if (srv.daily_capacity != null) {
            const srvCapRes = await query(
              `SELECT COUNT(DISTINCT o.id)::int AS cnt
               FROM orders o
               JOIN order_items oi ON oi.order_id = o.id
               WHERE o.shop_id = $1
                 AND oi.service_id = $2
                 AND o.status != 'CANCELLED'
                 AND o.delivery_date::date = $3::date`,
              [shopId, item.service_id, deliveryDay]
            );
            if ((srvCapRes.rows[0]?.cnt || 0) >= srv.daily_capacity) {
              return {
                available: false,
                reason: `${shop.name} has reached daily capacity for "${srv.name}" on ${deliveryDay}.`,
              };
            }
          }
        }
      }
    }

    const minDays = Math.max(1, Math.ceil(requiredHours / 24));
    const diffDays = Math.round(
      (new Date(`${deliveryDay}T00:00:00Z`) - new Date(`${pickupDay}T00:00:00Z`)) / (1000 * 60 * 60 * 24)
    );

    const earliest = new Date(`${pickupDay}T00:00:00Z`);
    earliest.setUTCDate(earliest.getUTCDate() + minDays);
    const earliestStr = earliest.toISOString().slice(0, 10);

    if (diffDays < minDays) {
      return {
        available: false,
        reason: `${shop.name} requires at least ${minDays} day(s) turnaround. Earliest available delivery date is ${earliestStr}.`,
        earliest_delivery_date: earliestStr,
      };
    }

    // 5. Active & Daily order capacity check
    const [activeRes, dailyRes] = await Promise.all([
      query(
        `SELECT COUNT(*)::int AS cnt FROM orders WHERE shop_id = $1 AND status NOT IN ('DELIVERED', 'CANCELLED')`,
        [shopId]
      ),
      query(
        `SELECT COUNT(*)::int AS cnt FROM orders WHERE shop_id = $1 AND status != 'CANCELLED' AND delivery_date::date = $2::date`,
        [shopId, deliveryDay]
      ),
    ]);

    if ((activeRes.rows[0]?.cnt || 0) >= (shop.max_active_orders ?? 50)) {
      return {
        available: false,
        reason: `${shop.name} has reached its maximum active order capacity.`,
        earliest_delivery_date: earliestStr,
      };
    }

    if ((dailyRes.rows[0]?.cnt || 0) >= effectiveMaxDailyOrders) {
      return {
        available: false,
        reason: `${shop.name} has reached full order capacity (${effectiveMaxDailyOrders}) for ${deliveryDay}. Please select another delivery date.`,
        earliest_delivery_date: earliestStr,
      };
    }

    return {
      available: true,
      shop_id: shop.id,
      turnaround: shop.turnaround,
      earliest_delivery_date: earliestStr,
      estimated_pickup_window: '9:00 AM - 12:00 PM',
    };
  },
};
