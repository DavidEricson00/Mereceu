import {
  findById,
  findByUsername,
  remove,
  update,
} from '../repositories/child.repository.js';

import { ERROR_CODES } from '@/constants/error-codes.js';
import { HTTP_STATUS } from '@/constants/http-status.js';
import { AppError } from '@/errors/app-error.js';
import { removeUndefined } from '@/utils/remove-undefined.js';
import type { UpdateChildInput } from '@/validations/child/update.schema.js';

async function findchildOrFail(id: string) {
  const child = await findById(id);

  if (!child) {
    throw new AppError(
      HTTP_STATUS.NOT_FOUND,
      ERROR_CODES.NOT_FOUND,
      'Criança não encontrada.',
    );
  }

  return child;
}

export async function findchildById(id: string) {
  const child = await findchildOrFail(id);

  return child;
};

export async function updateChild(
  id: string,
  data: UpdateChildInput,
) {
  await findchildOrFail(id);

  if (data.username !== undefined) {
    const existingChild = await findByUsername(data.username);

    if (existingChild && existingChild.id !== id) {
      throw new AppError(
        HTTP_STATUS.CONFLICT,
        ERROR_CODES.INVALID_INPUT,
        'Nome de usuário já está em uso.',
      );
    }
  }

  return update(id, removeUndefined(data));
}

export async function deleteChild(id: string) {
  await findchildOrFail(id);

  return remove(id);
}
