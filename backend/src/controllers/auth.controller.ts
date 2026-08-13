import { HTTP_STATUS } from '@constants/http-status.js';
import { SUCCESS_CODES } from '@constants/success-codes.js';
import { getCurrentUser } from '@services/auth.service.js';
import { successResponse } from '@utils/api-response.js';
import type {
  NextFunction,
  Request,
  Response,
} from 'express';

export async function me(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const currentUser = await getCurrentUser(
      req.user.id,
      req.user.role,
    );

    return res
      .status(HTTP_STATUS.OK)
      .json(
        successResponse(
          SUCCESS_CODES.FETCHED,
          'Usuário autenticado encontrado com sucesso.',
          currentUser,
        ),
      );
  } catch (error) {
    next(error);
  }
}
