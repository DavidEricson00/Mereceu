import type { Request } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '@/config/env.js';
import { AppError } from '@/errors/app-error.js';
import { HTTP_STATUS } from '@/constants/http-status.js';
import { ERROR_CODES } from '@/constants/error-codes.js';

type AuthenticatedUser = {
  id: string;
  role: string;
};

/**
 * TEMPORÁRIO: decodifica o JWT direto do header aqui, porque o middleware
 * `authenticate` ainda só faz a proteção básica (bloqueia sem token válido)
 * e não anexa o usuário decodificado no `req`.
 *
 * Quando o `authenticate` passar a fazer isso (ex: req.user = { id, role }),
 * troque o CORPO desta função para simplesmente:
 *
 *   return req.user as AuthenticatedUser;
 *
 * Nenhum controller que usa `getAuthenticatedUser(req)` precisa mudar —
 * só esta função.
 * 
 * Ass: Danillo Vaz
 */
export function getAuthenticatedUser(req: Request): AuthenticatedUser {
  const authHeader = req.headers.authorization;

  if (!authHeader || Array.isArray(authHeader)) {
    throw new AppError(
      HTTP_STATUS.UNAUTHORIZED,
      ERROR_CODES.UNAUTHORIZED,
      'Token não enviado.',
    );
  }
  const token = authHeader.replace('Bearer ', '');

  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as {
      sub: string;
      role: string;
    };
    return { id: payload.sub, role: payload.role };
  } catch {
    throw new AppError(
      HTTP_STATUS.UNAUTHORIZED,
      ERROR_CODES.UNAUTHORIZED,
      'Token inválido ou expirado.',
    );
  }
}