import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '@/config/env.js';
import { AppError } from '@/errors/app-error.js';
import { HTTP_STATUS } from '@/constants/http-status.js';
import { ERROR_CODES } from '@/constants/error-codes.js';

/**
 * TEMPORÁRIO — só proteção básica: bloqueia requisições sem token válido.
 * Ainda não anexa o usuário decodificado no `req` (isso fica pendente
 * pra quando a implementação definitiva for feita).
 * 
 * Ass Danillo Vaz
 */
export function authenticate(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;

  if (!authHeader || Array.isArray(authHeader)) {
    return next(
      new AppError(HTTP_STATUS.UNAUTHORIZED, ERROR_CODES.UNAUTHORIZED, 'Token não enviado.'),
    );
  }

  const token = authHeader.replace('Bearer ', '');

  try {
    jwt.verify(token, env.JWT_SECRET);
    next();
  } catch {
    next(
      new AppError(HTTP_STATUS.UNAUTHORIZED, ERROR_CODES.UNAUTHORIZED, 'Token inválido ou expirado.'),
    );
  }
}