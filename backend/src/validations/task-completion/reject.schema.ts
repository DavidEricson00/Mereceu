import { z } from 'zod';

const rejectionReasonSchema = z.preprocess((value) => {
  if (typeof value === 'string' && value.trim() === '') {
    return null;
  }

  return value;
}, z.string().trim().max(500, 'Motivo da recusa deve possuir no máximo 500 caracteres.').nullable());

export const rejectTaskCompletionSchema = z.preprocess(
  (value) => value ?? {},
  z.object({
    rejectionReason: rejectionReasonSchema.optional(),
  }),
);

export type RejectTaskCompletionInput = z.infer<
  typeof rejectTaskCompletionSchema
>;
