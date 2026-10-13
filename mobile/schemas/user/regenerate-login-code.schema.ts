
import { z } from 'zod';

export const regenerateLoginCodeResponseSchema = z.union([
  z.object({
    loginCode: z.string(),
  }),
  z.object({
    loginCode: z.object({
      loginCode: z.string(),
    }),
  }),
]);

export type RegenerateLoginCodeResponse = {
  loginCode: string;
};
