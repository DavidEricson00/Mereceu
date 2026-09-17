import { ERROR_CODES } from '@/constants/error-codes.js';
import { HTTP_STATUS } from '@/constants/http-status.js';
import { AppError } from '@/errors/app-error.js';
import { update, findById, remove } from '@/repositories/responsible.repository.js';
import { findByEmail } from '@/repositories/responsibleAuth.repository.js';
import { removeUndefined } from '@/utils/remove-undefined.js';
import { responsiblePublicSchema } from '@/validations/responsible/response.schema.js';
import type { UpdateResponsibleInput } from '@/validations/responsible/update.schema.js';

async function findResponsibleOrFail(id: string) {
  const responsible = await findById(id);

  if (!responsible) {
    throw new AppError(
      HTTP_STATUS.NOT_FOUND,
      ERROR_CODES.NOT_FOUND,
      'Responsável não encontrado.',
    );
  }

  return responsible;
}

export async function updateResponsible(
  id: string,
  data: UpdateResponsibleInput,
) {
  await findResponsibleOrFail(id);

  if (data.email !== undefined) {
    const existingResponsible = await findByEmail(data.email);

    if (existingResponsible && existingResponsible.id !== id) {
      throw new AppError(
        HTTP_STATUS.CONFLICT,
        ERROR_CODES.INVALID_INPUT,
        'Email já cadastrado.',
      );
    }
  }

  const updatedResponsible = await update(id, removeUndefined(data));

  return responsiblePublicSchema.parse(updatedResponsible);
}

export async function deleteResponsible(id: string) {
  await findResponsibleOrFail(id);

  await remove(id);
}
