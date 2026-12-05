import { z } from 'zod';

export const createCollectionAssignmentSchema = z.object({
  staff_id: z.string().uuid('Valid delivery staff ID is required'),
  order_ids: z.array(z.string().uuid()).min(1, 'Select at least one order'),
  notes: z.string().optional(),
});

export const updateCollectionItemSchema = z.object({
  status: z.enum(['COLLECTED', 'FAILED']),
  failure_reason: z.string().optional(),
});

export const verifyCollectionReceiptSchema = z.object({
  order_ids: z.array(z.string().uuid()).min(1, 'Select at least one order'),
  notes: z.string().optional(),
});
