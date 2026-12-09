import { ERROR_CODES } from '@constants/error-codes.js';
import { HTTP_STATUS } from '@constants/http-status.js';
import { AppError } from '@errors/app-error.js';
import {
  create,
  findByEmail,
  type ResponsibleWithOutPassword,
} from '@repositories/responsibleAuth.repository.js';
import bcrypt from 'bcrypt';

import { AUTH_ROLES } from '@/constants/auth.js';
import { BCRYPT_SALT_ROUNDS } from '@/constants/security.js';
import { STORAGE_FOLDERS } from '@/constants/storage.js';
import {
  discardFile,
  saveFile,
  withPhotoUrl,
} from '@/services/file.service.js';
import { generateAccessToken } from '@/utils/jwt.js';
import { sanitizeResponsible } from '@/utils/sanitize-responsible.js';
import type { LoginResponsibleInput } from '@/validations/responsible/login.schema.js';
import type { RegisterResponsibleInput } from '@/validations/responsible/register.schema.js';
import {
  loginResponsibleResponseSchema,
  responsiblePublicSchema,
} from '@/validations/responsible/response.schema.js';

export async function registerResponsible(
  data: RegisterResponsibleInput,
  file?: Express.Multer.File,
) {
  const responsibleExist = await findByEmail(data.email);

  if (responsibleExist) {
    throw new AppError(
      HTTP_STATUS.CONFLICT,
      ERROR_CODES.INVALID_INPUT,
      'Email já cadastrado.',
    );
  }

  const passwordHash = await bcrypt.hash(data.password, BCRYPT_SALT_ROUNDS);

  const newPhoto = file
    ? await saveFile(file, STORAGE_FOLDERS.RESPONSIBLE_PHOTOS)
    : undefined;

  let responsible: ResponsibleWithOutPassword;

  try {
    responsible = await create({
      name: data.name,
      email: data.email,
      password: passwordHash,
      ...(newPhoto ? { photoFileId: newPhoto.id } : {}),
    });
  } catch (error) {
    if (newPhoto) {
      await discardFile(newPhoto);
    }

    throw error;
  }

  return responsiblePublicSchema.parse(await withPhotoUrl(responsible));
}

export async function loginResponsible(data: LoginResponsibleInput) {
  const responsible = await findByEmail(data.email);

  if (!responsible) {
    throw new AppError(
      HTTP_STATUS.UNAUTHORIZED,
      ERROR_CODES.UNAUTHORIZED,
      'Email ou senha inválidos.',
    );
  }

  const senhaCorreta = await bcrypt.compare(
    data.password,
    responsible.password,
  );

  if (!senhaCorreta) {
    throw new AppError(
      HTTP_STATUS.UNAUTHORIZED,
      ERROR_CODES.UNAUTHORIZED,
      'Email ou senha inválidos.',
    );
  }

  const accessToken = generateAccessToken(
    responsible.id,
    AUTH_ROLES.RESPONSIBLE,
  );

  return loginResponsibleResponseSchema.parse({
    accessToken,
    user: await withPhotoUrl(sanitizeResponsible(responsible)),
  });
}
