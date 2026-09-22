import bcrypt from 'bcrypt';

import { ERROR_CODES } from '@/constants/error-codes.js';
import { HTTP_STATUS } from '@/constants/http-status.js';
import { BCRYPT_SALT_ROUNDS } from '@/constants/security.js';
import { AppError } from '@/errors/app-error.js';
import { findAdministratorFamilies } from '@/repositories/family.repository.js';
import {
  update,
  findById,
  remove,
  findResponsibleByIdWithPassword,
  updatePassword,
} from '@/repositories/responsible.repository.js';
import { findByEmail } from '@/repositories/responsibleAuth.repository.js';
import { removeUndefined } from '@/utils/remove-undefined.js';
import { responsiblePublicSchema } from '@/validations/responsible/response.schema.js';
import type { UpdateResponsiblePasswordInput } from '@/validations/responsible/update-password.schema.js';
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

  const administratorFamilies = await findAdministratorFamilies(id);

  if (administratorFamilies.length > 0) {
    throw new AppError(
      HTTP_STATUS.CONFLICT,
      ERROR_CODES.CONFLICT,
      'Você precisa deixar de ser administrador dessas famílias antes de excluir sua conta.',
      {
        families: administratorFamilies,
      },
    );
  }

  await remove(id);
}

export async function updateResponsiblePassword(
  id: string,
  data: UpdateResponsiblePasswordInput,
) {
  const responsible = await findResponsibleByIdWithPassword(id);

  if (!responsible) {
    throw new AppError(
      HTTP_STATUS.NOT_FOUND,
      ERROR_CODES.NOT_FOUND,
      'Responsável não encontrado.',
    );
  }

  const isCurrentPasswordValid = await bcrypt.compare(
    data.currentPassword,
    responsible.password,
  );

  if (!isCurrentPasswordValid) {
    throw new AppError(
      HTTP_STATUS.UNAUTHORIZED,
      ERROR_CODES.INVALID_INPUT,
      'Senha atual incorreta.',
    );
  }

  const hashedPassword = await bcrypt.hash(
    data.newPassword,
    BCRYPT_SALT_ROUNDS,
  );

  await updatePassword(id, hashedPassword);
}
