export const AUTH_ROLES = {
  CHILD: 'CHILD',
  RESPONSIBLE: 'RESPONSIBLE',
} as const;

export type AuthRole = (typeof AUTH_ROLES)[keyof typeof AUTH_ROLES];

