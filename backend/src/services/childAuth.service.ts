import { ERROR_CODES } from '@constants/error-codes.js';
import { HTTP_STATUS } from '@constants/http-status.js';
import { AppError } from '@errors/app-error.js';
import {
  createChild,
  findChildByLoginCode,
  findChildByUsername,
} from '@repositories/childAuth.repository.js';
import { generateLoginCode } from '@utils/loginCode.js';

import { AUTH_ROLES } from '@/constants/auth.js';
import { generateAccessToken } from '@/utils/jwt.js';
import type { LoginChildInput } from '@/validations/child/login.schema.js';
import type { RegisterChildInput } from '@/validations/child/register.schema.js';

async function gerarLoginCodeUnico(): Promise<string> {
  const MAX_TENTATIVAS = 10;

  for (let i = 0; i < MAX_TENTATIVAS; i++) {
    const codigo = generateLoginCode();

    const jaExiste = await findChildByLoginCode(codigo);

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

export async function registerChild(data: RegisterChildInput) {
  const childExist = await findChildByUsername(data.username);

  if (childExist) {
    throw new AppError(
      HTTP_STATUS.CONFLICT,
      ERROR_CODES.INVALID_INPUT,
      'Nome de usuário já cadastrado.',
    );
  }

  const loginCode = await gerarLoginCodeUnico();

  return createChild({
    name: data.name,
    username: data.username,
    loginCode,
    ...(data.photoUrl !== undefined && {
      photoUrl: data.photoUrl,
    }),
  });
}

export async function loginChild(data: LoginChildInput) {
  const child = await findChildByUsername(data.username);

  if (!child || child.loginCode !== data.loginCode) {
    throw new AppError(
      HTTP_STATUS.UNAUTHORIZED,
      ERROR_CODES.UNAUTHORIZED,
      'Usuário ou código de acesso incorretos.',
    );
  }

  const { loginCode, ...childWithoutLoginCode } = child;

  const accessToken = generateAccessToken(
    child.id,
    AUTH_ROLES.CHILD,
  );

  return {
    accessToken,
    user: childWithoutLoginCode,
  };
}
