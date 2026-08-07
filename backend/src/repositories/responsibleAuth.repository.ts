import prisma from '../config/prisma.js';
import type { Responsible } from '../generated/prisma/client.js';

export async function findResponsibleByEmail(email: string) {
  return prisma.responsible.findUnique({
    where: { email },
    select: {
      id: true,
      name: true,
      email: true,
      password: true,
      photoUrl: true,
    },
  });
}

export async function createResponsible(data: {
  name: string;
  email: string;
  password: string;
  photoUrl?: string;
}): Promise<Responsible> {
  return prisma.responsible.create({
    data,
  });
}
