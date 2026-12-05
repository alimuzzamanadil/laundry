import { z } from 'zod';

export const createAddressSchema = z.object({
  label: z.string().min(1).max(60).default('Home'),
  address_line: z.string().min(4, 'Address line is required'),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  is_default: z.boolean().optional().default(false),
});
