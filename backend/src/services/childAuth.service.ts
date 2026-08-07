import { randomInt } from 'node:crypto';

import {
  findChildByUsername,
  findChildByLoginCode,
  createChild,
} from '../repositories/childAuth.repository.js';

const CARACTERES_VALIDOS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function gerarCodigoAleatorio(tamanho: number): string {
  let codigo = '';
  for (let i = 0; i < tamanho; i++) {
    const indice = randomInt(0, CARACTERES_VALIDOS.length);
    codigo += CARACTERES_VALIDOS[indice];
  }
  return codigo;
}

async function gerarLoginCodeUnico(): Promise<string> {
  let codigo: string;
  let jaExiste;

  do {
    codigo = gerarCodigoAleatorio(8);
    jaExiste = await findChildByLoginCode(codigo);
  } while (jaExiste);

  return codigo;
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
    ...(data.photoUrl && { photoUrl: data.photoUrl }),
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
