import { z } from 'zod';

export const createDamageReportSchema = z.object({
  order_id: z.string().uuid('Valid order ID is required'),
  contact_phone: z.string().min(5, 'Contact phone is required'),
  contact_email: z.string().email('Valid contact email is required'),
  severity: z.enum(['MINOR', 'MODERATE', 'SEVERE']).default('MINOR'),
  description: z.string().min(10, 'Please describe the damage in at least 10 characters').max(2000),
});

export const respondDamageReportSchema = z.object({
  manager_feedback: z.string().min(5, 'Please provide clear feedback for the customer').max(2000),
  refund_amount: z.coerce.number().min(0, 'Refund amount cannot be negative').default(0),
  refund_status: z.enum(['NONE', 'APPROVED', 'PAID']).default('NONE'),
});

export const verifyDamageReportSchema = z.object({
  verified: z.boolean(),
  customer_verification_notes: z.string().max(1000).optional(),
});
