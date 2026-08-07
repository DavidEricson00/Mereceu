import { ERROR_CODES } from '@constants/error-codes.js';
import { HTTP_STATUS } from '@constants/http-status.js';
import { AppError } from '@errors/app-error.js';
import {
  createResponsible,
  findResponsibleByEmail,
} from '@repositories/responsibleAuth.repository.js';
import bcrypt from 'bcrypt';

import type { LoginResponsibleInput } from '@/validations/responsible/login.schema.js';
import type { RegisterResponsibleInput } from '@/validations/responsible/register.schema.js';

export async function registerResponsible(data: RegisterResponsibleInput) {
  const responsibleExist = await findResponsibleByEmail(data.email);

  if (responsibleExist) {
    throw new AppError(
      HTTP_STATUS.CONFLICT,
      ERROR_CODES.INVALID_INPUT,
      'Email já cadastrado.',
    );
  }

  const passwordHash = await bcrypt.hash(data.password, 10);

  const responsible = await createResponsible({
    name: data.name,
    email: data.email,
    password: passwordHash,
  });

  const { password, ...responsibleSemSenha } = responsible;

  return responsibleSemSenha;
}

export async function loginResponsible(data: LoginResponsibleInput) {
  const responsible = await findResponsibleByEmail(data.email);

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

  const { password, ...responsibleSemSenha } = responsible;

  return responsibleSemSenha;
}
