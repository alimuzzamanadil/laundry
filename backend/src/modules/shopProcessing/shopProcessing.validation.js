import { z } from 'zod';

export const handoverToShopSchema = z.object({
  order_ids: z.array(z.string().uuid()).min(1, 'Select at least one order'),
  staff_id: z.string().uuid().optional().nullable(),
});

export const shopRespondSchema = z.object({
  action: z.enum(['ACCEPT', 'REJECT']),
  reason: z.string().optional(),
});

export const shopProgressSchema = z.object({
  status: z.enum(['PROCESSING', 'READY_FOR_COLLECTION']),
  notes: z.string().optional(),
});
