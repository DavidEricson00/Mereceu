import type { ResponsibleWithPassword } from '@repositories/responsibleAuth.repository.js';

export type ResponsiblePublic = Omit<
  ResponsibleWithPassword,
  'password'
>;

export function sanitizeResponsible(
  responsible: ResponsibleWithPassword,
): ResponsiblePublic {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password: _, ...publicResponsible } = responsible;

  return publicResponsible;
}

