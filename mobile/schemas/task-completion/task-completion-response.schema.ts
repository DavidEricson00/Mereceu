import { z } from 'zod';

import {
  taskCategorySchema,
  taskStatusSchema,
} from '@/schemas/task/task-enums.schema';

import {
  taskCompletionStatusSchema,
} from './task-completion-enums.schema';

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

export const taskCompletionResponseSchema = z.object({
  id: z.string().uuid(),
  taskId: z.string().uuid().nullable(),
  childId: z.string().uuid(),
  taskTitle: z.string(),
  taskPoints: z.number().int(),
  taskCategory: taskCategorySchema,
  status: taskCompletionStatusSchema,
  completedAt: z.coerce.date(),
  reviewedById: z.string().uuid().nullable(),
  reviewedAt: z.coerce.date().nullable(),
  rejectionReason: z.string().nullable(),
  proofUrl: z.string().nullable(),

  task: taskCompletionTaskSummarySchema.nullable(),
  child: taskCompletionChildSummarySchema,
  reviewedBy: taskCompletionReviewerSummarySchema.nullable(),
});

export const taskCompletionListResponseSchema = z.array(
  taskCompletionResponseSchema,
);

export type TaskCompletionResponse = z.infer<
  typeof taskCompletionResponseSchema
>;