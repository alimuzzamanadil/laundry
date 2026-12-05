import { z } from 'zod';
import { DELIVERY_STATUS } from '../../shared/constants/orderStatus.js';

export const assignDeliverySchema = z.object({
  order_id: z.string().uuid('Invalid order ID'),
  staff_id: z.string().uuid('Invalid staff ID'),
  task_type: z.enum(['PICKUP', 'DELIVERY']),
  notes: z.string().optional(),
});

export const updateDeliveryStatusSchema = z.object({
  status: z.nativeEnum(DELIVERY_STATUS),
  notes: z.string().optional(),
});

export const createCustomerDeliveryAssignmentSchema = z.object({
  staff_id: z.string().uuid('Valid delivery staff ID is required'),
  order_ids: z.array(z.string().uuid()).min(1, 'Select at least one order'),
  notes: z.string().optional(),
});

export const completeCustomerDeliverySchema = z.object({
  collected_amount: z.coerce.number().min(0, 'Collected amount cannot be negative'),
  notes: z.string().optional(),
});

export const failCustomerDeliverySchema = z.object({
  failure_reason: z.string().min(3, 'Failure reason is required'),
});
