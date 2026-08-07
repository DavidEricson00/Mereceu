import type { Responsible } from '../generated/prisma/client.js';
import prisma from '../lib/prisma.js';

export async function findByEmail(email: string) {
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

export async function create(data: {
  name: string;
  email: string;
  password: string;
  photoUrl?: string;
}): Promise<Responsible> {
  return prisma.responsible.create({
    data,
  });
}
