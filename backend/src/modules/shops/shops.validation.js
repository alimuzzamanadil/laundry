import { z } from 'zod';

const existingServiceSchema = z.object({
  service_id: z.string().uuid('Invalid service ID'),
  price: z.coerce.number().min(0, 'Price must be 0 or greater'),
  turnaround: z.string().optional(),
});

const newServiceSchema = z.object({
  name: z.string().min(2, 'Service name must be at least 2 characters'),
  description: z.string().optional(),
  category: z.string().min(2).max(50).optional().default('GENERAL'),
  unit_type: z.enum(['KG', 'PIECE', 'PAIR', 'ITEM']).optional().default('PIECE'),
  price: z.coerce.number().min(0, 'Price must be 0 or greater'),
  turnaround: z.string().optional(),
});

export const registerShopSchema = z
  .object({
    name: z.string().min(2, 'Shop name must be at least 2 characters'),
    tagline: z.string().max(200).optional(),
    description: z.string().optional(),
    location: z.string().min(5, 'Shop address / location is required'),
    area: z.string().optional(),
    phone: z.string().min(5, 'Contact phone number is required'),
    hours: z.string().optional(),
    turnaround: z.string().optional(),
    delivery_fee: z.coerce.number().min(0, 'Delivery fee cannot be negative').optional().default(0),
    latitude: z.coerce.number().min(-90).max(90).optional().nullable(),
    longitude: z.coerce.number().min(-180).max(180).optional().nullable(),
    services: z.array(existingServiceSchema).optional().default([]),
    new_services: z.array(newServiceSchema).optional().default([]),
  })
  .refine(
    (data) => (data.services?.length || 0) + (data.new_services?.length || 0) > 0,
    {
      message: 'Select or add at least one service offered by your shop',
      path: ['services'],
    }
  );

export const updateMyShopSchema = z.object({
  name: z.string().min(2).optional(),
  tagline: z.string().max(200).optional(),
  description: z.string().optional(),
  location: z.string().min(5).optional(),
  area: z.string().optional(),
  phone: z.string().min(5).optional(),
  hours: z.string().optional(),
  turnaround: z.string().optional(),
  delivery_fee: z.coerce.number().min(0).optional(),
  latitude: z.coerce.number().min(-90).max(90).optional().nullable(),
  longitude: z.coerce.number().min(-180).max(180).optional().nullable(),
});

export const upsertShopServiceSchema = z.object({
  service_id: z.string().uuid().optional(),
  name: z.string().min(2).optional(),
  description: z.string().optional(),
  category: z.string().min(2).max(50).optional().default('GENERAL'),
  unit_type: z.enum(['KG', 'PIECE', 'PAIR', 'ITEM']).optional().default('PIECE'),
  price: z.coerce.number().min(0, 'Price must be 0 or greater'),
  turnaround: z.string().optional().default('24 hrs'),
  min_quantity: z.coerce.number().positive().optional().default(1),
  processing_hours: z.coerce.number().int().min(1).optional().default(24),
  daily_capacity: z.coerce.number().int().min(1).optional().nullable(),
  is_temporarily_unavailable: z.boolean().optional().default(false),
});

export const createReviewSchema = z.object({
  order_id: z.string().uuid('Valid order ID is required'),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().max(1000).optional(),
});

export const weeklyHoursSchema = z.object({
  shifts: z
    .array(
      z.object({
        day_of_week: z.coerce.number().int().min(0).max(6),
        shift_index: z.coerce.number().int().min(1).default(1),
        is_enabled: z.boolean(),
        open_time: z.string().min(4),
        close_time: z.string().min(4),
      })
    )
    .min(1),
});

export const createExceptionSchema = z.object({
  start_date: z.string().min(10),
  end_date: z.string().min(10),
  exception_type: z.enum(['CLOSED', 'NO_NEW_ORDERS', 'NO_PROCESSING', 'CUSTOM_HOURS', 'REDUCED_CAPACITY']),
  custom_open_time: z.string().optional().nullable(),
  custom_close_time: z.string().optional().nullable(),
  reduced_max_orders: z.coerce.number().int().min(0).optional().nullable(),
  reason: z.string().max(500).optional().nullable(),
  acknowledge_conflicts: z.boolean().optional().default(false),
});

export const updateAcceptanceSchema = z.object({
  accepting_orders: z.boolean().optional(),
  pause_until: z.string().optional().nullable(),
  vacation_start: z.string().optional().nullable(),
  vacation_end: z.string().optional().nullable(),
});

export const updateCapacitySchema = z.object({
  max_daily_orders: z.coerce.number().int().min(1).optional(),
  max_daily_weight_kg: z.coerce.number().min(0).optional(),
  max_active_orders: z.coerce.number().int().min(1).optional(),
});

export const updateOrderNotesSchema = z.object({
  shop_notes: z.string().max(1000).optional().nullable(),
  issue_reported: z.string().max(1000).optional().nullable(),
});
