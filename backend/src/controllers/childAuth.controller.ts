import type { Child } from '../generated/prisma/client.js';
import prisma from '../lib/prisma.js';

export async function findByUsername(username: string): Promise<Child | null> {
  return prisma.child.findUnique({
    where: { username },
  });
}

// Usada pelo service pra checar se um loginCode gerado já existe (unicidade)
export async function findByLoginCode(
  loginCode: string,
): Promise<Child | null> {
  return prisma.child.findUnique({
    where: { loginCode },
  });
}

// Recebe o loginCode já pronto (gerado pelo service) — repository só grava.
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
