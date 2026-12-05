import { z } from 'zod';

export const createSquadSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, 'Squad name must be at least 2 characters').max(100),
    description: z.string().trim().max(400).optional().default(''),
    image: z.string().url().optional().or(z.literal('')),
    memberEmails: z.array(z.string().trim().email()).optional().default([]),
  }),
});

export const updateSquadSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(100).optional(),
    description: z.string().trim().max(400).optional(),
    image: z.string().url().optional().or(z.literal('')),
  }),
});

export const joinSquadSchema = z.object({
  body: z.object({
    inviteCode: z.string().trim().min(4, 'Invitation code is required'),
  }),
});

export const addMemberSchema = z.object({
  body: z.object({
    email: z.string().trim().email('Valid member email is required'),
    role: z.enum(['admin', 'member']).optional().default('member'),
  }),
});

export const changeMemberRoleSchema = z.object({
  body: z.object({
    role: z.enum(['admin', 'member']),
  }),
});
