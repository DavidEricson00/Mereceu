import { z } from 'zod';

export const taskCompletionStatusSchema = z.enum([
  'EM_ANALISE',
  'APROVADA',
  'RECUSADA',
]);

export type TaskCompletionStatus = z.infer<
  typeof taskCompletionStatusSchema
>;