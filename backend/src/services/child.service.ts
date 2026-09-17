import {
  findById,
  findByLoginCode,
  findByUsername,
  remove,
  update,
  updateLoginCode,
} from '../repositories/child.repository.js';

import { ERROR_CODES } from '@/constants/error-codes.js';
import { HTTP_STATUS } from '@/constants/http-status.js';
import { AppError } from '@/errors/app-error.js';
import { generateLoginCode } from '@/utils/loginCode.js';
import { removeUndefined } from '@/utils/remove-undefined.js';
import { childPublicSchema } from '@/validations/child/response.schema.js';
import type { UpdateChildInput } from '@/validations/child/update.schema.js';

async function gerarLoginCodeUnico(): Promise<string> {
  const MAX_TENTATIVAS = 10;

  for (let i = 0; i < MAX_TENTATIVAS; i++) {
    const codigo = generateLoginCode();

    const jaExiste = await findByLoginCode(codigo);

    if (!jaExiste) {
      return codigo;
    }
  }

  throw new AppError(
    HTTP_STATUS.INTERNAL_SERVER_ERROR,
    ERROR_CODES.INTERNAL_SERVER_ERROR,
    'Não foi possível gerar um código de acesso único. Tente novamente.',
  );
}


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

  const updatedChild = await update(id, removeUndefined(data));

  return childPublicSchema.parse(updatedChild);
}

export async function deleteChild(id: string) {
  await findchildOrFail(id);

  return remove(id);
}

export async function regenerateChildLoginCode(id: string) {
  await findchildOrFail(id);

  const newLoginCode = await gerarLoginCodeUnico();

  await updateLoginCode(id, newLoginCode);

  return { loginCode: newLoginCode };
}
