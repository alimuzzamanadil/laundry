import { z } from 'zod';

export const verifyHandoverSchema = z.object({
  status: z.enum(['VERIFIED', 'DISPUTED']),
  notes: z.string().optional(),
});
