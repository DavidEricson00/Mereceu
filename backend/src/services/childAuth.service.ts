import { ERROR_CODES } from '@constants/error-codes.js';
import { HTTP_STATUS } from '@constants/http-status.js';
import { AppError } from '@errors/app-error.js';
import {
  create,
  findByLoginCode,
  findByUsername,
  type ChildWithLoginCode,
} from '@repositories/child.repository.js';
import { generateLoginCode } from '@utils/loginCode.js';

import { AUTH_ROLES } from '@/constants/auth.js';
import { STORAGE_FOLDERS } from '@/constants/storage.js';
import {
  discardFile,
  saveFile,
  withPhotoUrl,
} from '@/services/file.service.js';
import { generateAccessToken } from '@/utils/jwt.js';
import { sanitizeChild } from '@/utils/sanitize-child.js';
import type { LoginChildInput } from '@/validations/child/login.schema.js';
import type { RegisterChildInput } from '@/validations/child/register.schema.js';
import {
  childCreatedResponseSchema,
  loginChildResponseSchema,
} from '@/validations/child/response.schema.js';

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

export async function registerChild(
  data: RegisterChildInput,
  file?: Express.Multer.File,
) {
  const childExist = await findByUsername(data.username);

  if (childExist) {
    throw new AppError(
      HTTP_STATUS.CONFLICT,
      ERROR_CODES.INVALID_INPUT,
      'Nome de usuário já cadastrado.',
    );
  }

  const loginCode = await gerarLoginCodeUnico();

  const newPhoto = file
    ? await saveFile(file, STORAGE_FOLDERS.CHILD_PHOTOS)
    : undefined;

  let child: ChildWithLoginCode;

  try {
    child = await create({
      name: data.name,
      username: data.username,
      loginCode,
      recoveryEmail: data.recoveryEmail,
      ...(newPhoto ? { photoFileId: newPhoto.id } : {}),
    });
  } catch (error) {
    if (newPhoto) {
      await discardFile(newPhoto);
    }

    throw error;
  }

  return childCreatedResponseSchema.parse(await withPhotoUrl(child));
}

export async function loginChild(data: LoginChildInput) {
  const child = await findByUsername(data.username);

  if (!child || child.loginCode !== data.loginCode) {
    throw new AppError(
      HTTP_STATUS.UNAUTHORIZED,
      ERROR_CODES.UNAUTHORIZED,
      'Usuário ou código de acesso incorretos.',
    );
  }

  const accessToken = generateAccessToken(child.id, AUTH_ROLES.CHILD);

  return loginChildResponseSchema.parse({
    accessToken,
    user: await withPhotoUrl(sanitizeChild(child)),
  });
}
