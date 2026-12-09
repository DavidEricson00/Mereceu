import { z } from 'zod';

export const taskCompletionFamilyParamsSchema = z.object({
  familyId: z.uuid('familyId deve ser um UUID válido.'),
});

export const taskCompletionParamsSchema =
  taskCompletionFamilyParamsSchema.extend({
    completionId: z.uuid('completionId deve ser um UUID válido.'),
  });

export type TaskCompletionFamilyParams = z.infer<
  typeof taskCompletionFamilyParamsSchema
>;

export type TaskCompletionParams = z.infer<typeof taskCompletionParamsSchema>;
