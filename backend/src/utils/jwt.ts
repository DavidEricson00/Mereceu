import { env } from '@config/env.js';
import type { AuthRole } from '@constants/auth.js';
import { AUTH_ROLES } from '@constants/auth.js';
import { JWT_EXPIRES_IN } from '@constants/auth.js';
import jwt, { type JwtPayload } from 'jsonwebtoken';

export interface AccessTokenPayload extends JwtPayload {
  sub: string;
  role: AuthRole;
}

export function generateAccessToken(
  userId: string,
  role: AuthRole,
): string {
  return jwt.sign(
    {
      sub: userId,
      role,
    },
    env.JWT_SECRET,
    {
      expiresIn: JWT_EXPIRES_IN,
    },
  );
}

export function verifyAccessToken(
  token: string,
): AccessTokenPayload {
  const payload = jwt.verify(token, env.JWT_SECRET);

  if (
    typeof payload !== 'object' ||
    payload === null ||
    typeof payload.sub !== 'string' ||
    !Object.values(AUTH_ROLES).includes(
      payload.role as AuthRole,
    )
  ) {
    throw new Error('Invalid token payload.');
  }

  return {
    ...payload,
    sub: payload.sub,
    role: payload.role as AuthRole,
  };
}

