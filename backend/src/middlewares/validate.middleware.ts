import { ERROR_CODES } from '@constants/error-codes.js';
import { HTTP_STATUS } from '@constants/http-status.js';
import { AppError } from '@errors/app-error.js';
import type { NextFunction, Request, Response } from 'express';
import type { ZodType } from 'zod';

/**
 * Middleware de validação genérico: valida o req.body contra qualquer schema Zod.
 * Uso: router.post('/rota', validate(algumSchema), handler)
 *
 * Se o body for inválido, corta o fluxo aqui e devolve 400 com os detalhes do Zod
 * (result.error.flatten()) — o handler nunca chega a ser chamado.
 *
 * Se for válido, substitui req.body pelo resultado de result.data (não pelo body cru).
 * Isso importa porque o Zod pode transformar dados durante o parse (ex: trim, coerce,
 * valores default) — então o handler sempre recebe o body já "limpo" e tipado, nunca
 * o que o cliente mandou originalmente.
 */
export function validate<T>(schema: ZodType<T>) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      return next(
        new AppError(
          HTTP_STATUS.BAD_REQUEST,
          ERROR_CODES.INVALID_INPUT,
          'Dados inválidos.',
          result.error.flatten(),
        ),
      );
    }

    req.body = result.data;

    return next();
  };
}
