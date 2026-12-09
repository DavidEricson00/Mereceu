import type { AuthRole } from '@constants/auth.js';
import { AUTH_ROLES } from '@constants/auth.js';
import { ERROR_CODES } from '@constants/error-codes.js';
import { HTTP_STATUS } from '@constants/http-status.js';
import { AppError } from '@errors/app-error.js';
import {
  findChildById,
  findResponsibleById,
} from '@repositories/auth.repository.js';
import { meResponseSchema } from '@validations/auth/response.schema.js';

import { withPhotoUrl } from '@/services/file.service.js';

export async function getCurrentUser(userId: string, role: AuthRole) {
  if (role === AUTH_ROLES.CHILD) {
    const child = await findChildById(userId);

    if (!child) {
      throw new AppError(
        HTTP_STATUS.NOT_FOUND,
        ERROR_CODES.RESOURCE_NOT_FOUND,
        'Usuário não encontrado.',
      );
    }

    return meResponseSchema.parse({
      role,
      user: await withPhotoUrl(child),
    });
  }

  const responsible = await findResponsibleById(userId);

  if (!responsible) {
    throw new AppError(
      HTTP_STATUS.NOT_FOUND,
      ERROR_CODES.RESOURCE_NOT_FOUND,
      'Usuário não encontrado.',
    );
  }

  return meResponseSchema.parse({
    role,
    user: await withPhotoUrl(responsible),
  });
}
