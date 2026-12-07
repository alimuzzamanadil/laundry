import { z } from 'zod';
import { ORDER_STATUS } from '../../shared/constants/orderStatus.js';

export const createOrderSchema = z
  .object({
    shop_id: z.string().uuid('Please select a laundry shop'),
    pickup_address_id: z.string().uuid().optional().nullable(),
    pickup_address: z.string().min(5, 'Pickup address is required'),
    delivery_address: z.string().min(5, 'Delivery address is required'),
    pickup_lat: z.coerce.number().min(-90).max(90).optional(),
    pickup_lng: z.coerce.number().min(-180).max(180).optional(),
    delivery_lat: z.coerce.number().min(-90).max(90).optional(),
    delivery_lng: z.coerce.number().min(-180).max(180).optional(),
    pickup_date: z.string().min(1, 'Pickup date is required'),
    delivery_date: z.string().optional().nullable(),
    notes: z.string().optional(),
    items: z
      .array(
        z.object({
          service_id: z.string().uuid('Invalid service ID'),
          quantity: z.number().positive('Quantity must be greater than 0'),
        })
      )
      .min(1, 'Order must contain at least one item'),
  })
  .refine(
    (data) =>
      Boolean(data.pickup_address_id) ||
      (typeof data.pickup_lat === 'number' && typeof data.pickup_lng === 'number'),
    {
      message: 'Pickup location coordinates (or a saved pickup address) are required for branch routing.',
      path: ['pickup_lat'],
    }
  );

export const updateStatusSchema = z.object({
  status: z.nativeEnum(ORDER_STATUS),
  notes: z.string().optional(),
});
