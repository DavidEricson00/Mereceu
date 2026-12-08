import { z } from 'zod';

import {
  taskCategorySchema,
  taskCompletionStatusSchema,
  taskStatusSchema,
} from '@/validations/shared/enums.schema.js';

export const taskCompletionTaskSummarySchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  category: taskCategorySchema,
  points: z.number().int(),
  requiredProof: z.boolean(),
  status: taskStatusSchema,
});

export const taskCompletionChildSummarySchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  username: z.string(),
  photoUrl: z.string().nullable(),
});

export const taskCompletionReviewerSummarySchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  photoUrl: z.string().nullable(),
});

export const taskCompletionPublicSchema = z.object({
  id: z.string().uuid(),
  taskId: z.string().uuid(),
  childId: z.string().uuid(),
  status: taskCompletionStatusSchema,
  completedAt: z.coerce.date(),
  reviewedById: z.string().uuid().nullable(),
  reviewedAt: z.coerce.date().nullable(),
  rejectionReason: z.string().nullable(),
  proofUrl: z.string().nullable(),
  task: taskCompletionTaskSummarySchema,
  child: taskCompletionChildSummarySchema,
  reviewedBy: taskCompletionReviewerSummarySchema.nullable(),
});

export type TaskCompletionPublic = z.infer<typeof taskCompletionPublicSchema>;
