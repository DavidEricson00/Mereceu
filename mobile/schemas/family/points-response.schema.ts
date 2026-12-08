import { z } from 'zod';

export const childPointsResponseSchema = z.object({
  childId: z.string().uuid(),
  familyId: z.string().uuid(),
  points: z.number().int(),
});

export type ChildPointsResponse = z.infer<
  typeof childPointsResponseSchema
>;