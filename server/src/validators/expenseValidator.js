import { z } from 'zod';

const participantInputSchema = z.object({
  userId: z.string().min(1, 'Participant userId is required'),
  shareAmount: z.number().nonnegative().optional(),
  percentage: z.number().min(0).max(100).optional(),
  shares: z.number().nonnegative().optional(),
});

export const createExpenseSchema = z.object({
  body: z.object({
    squadId: z.string().min(1, 'squadId is required'),
    title: z.string().trim().min(1, 'Title is required').max(140),
    description: z.string().trim().max(500).optional().default(''),
    totalAmount: z.number().positive('totalAmount must be greater than 0'),
    paidBy: z.string().min(1, 'paidBy is required'),
    splitType: z.enum(['equal', 'exact', 'percentage', 'shares']),
    participants: z.array(participantInputSchema).min(1, 'At least one participant is required'),
    category: z.string().trim().max(60).optional().default('Other'),
    expenseDate: z.string().optional(),
    receiptUrl: z.string().trim().max(500).optional().or(z.literal('')),
  }),
});

export const updateExpenseSchema = z.object({
  body: z.object({
    title: z.string().trim().min(1).max(140).optional(),
    description: z.string().trim().max(500).optional(),
    totalAmount: z.number().positive().optional(),
    paidBy: z.string().min(1).optional(),
    splitType: z.enum(['equal', 'exact', 'percentage', 'shares']).optional(),
    participants: z.array(participantInputSchema).min(1).optional(),
    category: z.string().trim().max(60).optional(),
    expenseDate: z.string().optional(),
    receiptUrl: z.string().trim().max(500).optional().or(z.literal('')),
  }),
});
