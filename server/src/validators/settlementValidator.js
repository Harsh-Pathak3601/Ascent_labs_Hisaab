import { z } from 'zod';

export const createSettlementSchema = z.object({
  body: z.object({
    squadId: z.string().min(1, 'squadId is required'),
    fromUser: z.string().min(1, 'fromUser is required'),
    toUser: z.string().min(1, 'toUser is required'),
    amount: z.number().positive('Amount must be greater than 0'),
    status: z.enum(['pending', 'completed']).optional().default('pending'),
    paymentMethod: z.string().trim().max(50).optional().default(''),
    note: z.string().trim().max(300).optional().default(''),
  }),
});

export const updateSettlementSchema = z.object({
  body: z.object({
    status: z.enum(['pending', 'completed', 'disputed', 'cancelled']),
    paymentMethod: z.string().trim().max(50).optional(),
    note: z.string().trim().max(300).optional(),
  }),
});
