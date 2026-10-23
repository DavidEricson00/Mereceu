import {
  findById,
  findByLoginCode,
  findByUsername,
  remove,
  update,
  updateLoginCode,
  type ChildWithOutLoginCode,
} from '../repositories/child.repository.js';

import { ERROR_CODES } from '@/constants/error-codes.js';
import { HTTP_STATUS } from '@/constants/http-status.js';
import { STORAGE_FOLDERS } from '@/constants/storage.js';
import { AppError } from '@/errors/app-error.js';
import {
  discardFile,
  saveFile,
  withPhotoUrl,
} from '@/services/file.service.js';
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
  file?: Express.Multer.File,
) {
  const currentChild = await findchildOrFail(id);

  if (Object.keys(data).length === 0 && !file) {
    throw new AppError(
      HTTP_STATUS.BAD_REQUEST,
      ERROR_CODES.INVALID_INPUT,
      'Informe pelo menos um campo ou uma foto para atualizar.',
    );
  }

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

  const newPhoto = file
    ? await saveFile(file, STORAGE_FOLDERS.CHILD_PHOTOS)
    : undefined;

  let updatedChild: ChildWithOutLoginCode;

  try {
    updatedChild = await update(id, {
      ...removeUndefined(data),
      ...(newPhoto ? { photoFileId: newPhoto.id } : {}),
    });
  } catch (error) {
    if (newPhoto) {
      await discardFile(newPhoto);
    }

    throw error;
  }

  if (newPhoto && currentChild.photo) {
    await discardFile(currentChild.photo);
  }

  return childPublicSchema.parse(await withPhotoUrl(updatedChild));
}

export async function deleteChild(id: string) {
  const currentChild = await findchildOrFail(id);

  await remove(id);

  if (currentChild.photo) {
    await discardFile(currentChild.photo);
  }
}

export async function regenerateChildLoginCode(id: string) {
  await findchildOrFail(id);

  const newLoginCode = await gerarLoginCodeUnico();

  await updateLoginCode(id, newLoginCode);

  return { loginCode: newLoginCode };
}
