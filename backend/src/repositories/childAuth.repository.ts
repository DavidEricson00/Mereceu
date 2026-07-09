import prisma from '../lib/prisma.js';
import type { Child } from '../generated/prisma/client.js';

export async function findByUsername(username: string): Promise<Child | null> {
  return prisma.child.findUnique({
    where: { username },
  });
}

export async function findByLoginCode(loginCode: string): Promise<Child | null> {
  return prisma.child.findUnique({
    where: { loginCode },
  });
}

export async function create(data: {
  name: string;
  username: string;
  loginCode: string;
  photoUrl?: string;
}): Promise<Child> {
  return prisma.child.create({
    data,
  });
}

const CARACTERES_VALIDOS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function gerarCodigoAleatorio(tamanho: number): string {
  let codigo = '';
  for (let i = 0; i < tamanho; i++) {
    const indice = Math.floor(Math.random() * CARACTERES_VALIDOS.length);
    codigo += CARACTERES_VALIDOS[indice];
  }
  return codigo;
}

async function gerarLoginCodeUnico(): Promise<string> {
  let codigo: string;
  let jaExiste: Child | null;

  do {
    codigo = gerarCodigoAleatorio(8);
    jaExiste = await findByLoginCode(codigo);
  } while (jaExiste);

  return codigo;
}