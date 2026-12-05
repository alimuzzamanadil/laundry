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
});
