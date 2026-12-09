import { z } from 'zod';

import {
  FAMILY_ROLES,
  REWARD_REDEMPTION_STATUSES,
  REWARD_TYPES,
  TASK_CATEGORIES,
  TASK_COMPLETION_STATUSES,
  TASK_STATUSES,
} from '@/constants/enums.js';

export const familyRoleSchema = z.enum(FAMILY_ROLES);

export const taskCategorySchema = z.enum(TASK_CATEGORIES);

export const taskStatusSchema = z.enum(TASK_STATUSES);

export const taskCompletionStatusSchema = z.enum(TASK_COMPLETION_STATUSES);

export const rewardTypeSchema = z.enum(REWARD_TYPES);

export const rewardRedemptionStatusSchema = z.enum(REWARD_REDEMPTION_STATUSES);
