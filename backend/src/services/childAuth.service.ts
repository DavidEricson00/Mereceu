import { generateLoginCode } from '../utils/loginCode.js';

import {
  findChildByUsername,
  findChildByLoginCode,
  createChild,
} from '../repositories/childAuth.repository.js';

async function gerarLoginCodeUnico(): Promise<string> {
  const MAX_TENTATIVAS = 10;

  for (let i = 0; i < MAX_TENTATIVAS; i++) {
    const codigo = generateLoginCode();

    const jaExiste = await findChildByLoginCode(codigo);

    if (!jaExiste) {
      return codigo;
    }
  }

  throw new Error(
    'Não foi possível gerar um código de acesso único. Tente novamente.',
  );
}

export async function registerChild(data: {
  name: string;
  username: string;
  photoUrl?: string;
}) {
  const childExist = await findChildByUsername(data.username);

  if (childExist) {
    throw new Error('Nome de usuário já cadastrado.');
  }

  const loginCode = await gerarLoginCodeUnico();

  const child = await createChild({
    name: data.name,
    username: data.username,
    loginCode,
    ...(data.photoUrl !== undefined && {
      photoUrl: data.photoUrl,
    }),
  });

  return child;
}

export async function loginChild(data: {
  username: string;
  loginCode: string;
}) {
  const child = await findChildByUsername(data.username);

  if (!child) {
    throw new Error('Usuário ou código de acesso incorretos.');
  }

  if (child.loginCode !== data.loginCode) {
    throw new Error('Usuário ou código de acesso incorretos.');
  }

  const { loginCode, ...childSemCodigo } = child;

  return childSemCodigo;
}