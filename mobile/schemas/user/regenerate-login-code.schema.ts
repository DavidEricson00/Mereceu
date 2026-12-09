
import { z } from 'zod';

export const regenerateLoginCodeResponseSchema = z.object({
  loginCode: z.string(),
});

export type RegenerateLoginCodeResponse = z.infer<
  typeof regenerateLoginCodeResponseSchema
>;
