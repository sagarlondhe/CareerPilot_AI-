import { z } from 'zod';

export const resumeIdSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, 'Resume ID is invalid')
});

export const resumeListSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});
