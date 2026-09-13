export const LOGIN_CODE_LENGTH = 8;

export const VALID_CHARACTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';


export const JWT_EXPIRES_IN = '7d' as const;

export const AUTH_ROLES = {
  CHILD: 'CHILD',
  RESPONSIBLE: 'RESPONSIBLE',
} as const;

export type AuthRole = (typeof AUTH_ROLES)[keyof typeof AUTH_ROLES];
