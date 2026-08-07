import type { Responsible } from '../generated/prisma/client.js';
import prisma from '../lib/prisma.js';

export async function findByEmail(email: string): Promise<Responsible | null> {
  return prisma.responsible.findUnique({
    where: { email },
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
