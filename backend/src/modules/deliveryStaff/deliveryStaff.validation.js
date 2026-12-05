import { z } from 'zod';

export const createBranchStaffSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  phone: z.string().optional(),
  vehicle_type: z.string().optional(),
});

export const updateBranchStaffSchema = z.object({
  name: z.string().min(2).optional(),
  phone: z.string().optional(),
  vehicle_type: z.string().optional(),
  is_active: z.boolean().optional(),
});
