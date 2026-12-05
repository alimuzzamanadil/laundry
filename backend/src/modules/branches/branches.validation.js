import { z } from 'zod';

const coordinateSchema = z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]);

const polygonSchema = z.object({
  type: z.literal('Polygon'),
  coordinates: z.array(z.array(coordinateSchema).min(4)).min(1),
});

export const createBranchSchema = z.object({
  name: z.string().min(2, 'Branch name is required'),
  address: z.string().min(4, 'Branch address is required'),
  phone: z.string().min(5, 'Phone is required'),
  email: z.string().email().optional().or(z.literal('')),
  manager_id: z.string().uuid().optional().nullable(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  service_polygon: polygonSchema,
  status: z.enum(['ACTIVE', 'INACTIVE']).optional().default('ACTIVE'),
});

export const updateBranchSchema = z.object({
  name: z.string().min(2).optional(),
  address: z.string().min(4).optional(),
  phone: z.string().min(5).optional(),
  email: z.string().email().optional().or(z.literal('')),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  service_polygon: polygonSchema.optional(),
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
});

export const assignManagerSchema = z.object({
  manager_id: z.string().uuid('Valid manager user ID is required').nullable(),
});
