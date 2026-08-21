import type { ChildWithLoginCode } from '@repositories/childAuth.repository.js';

export type ChildPublic = Omit<
  ChildWithLoginCode,
  'loginCode'
>;

export function sanitizeChild(
  child: ChildWithLoginCode,
): ChildPublic {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { loginCode: _, ...publicChild } = child;

  return publicChild;
}
