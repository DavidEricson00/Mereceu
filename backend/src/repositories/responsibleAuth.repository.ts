import prisma from '@config/prisma.js';

export type ResponsibleWithPassword = {
  id: string;
  name: string;
  email: string;
  password: string;
  photoUrl: string | null;
  createdAt: Date;
};

export async function findResponsibleByEmail(
  email: string,
): Promise<ResponsibleWithPassword | null> {
  return prisma.responsible.findUnique({
    where: { email },
    select: {
      id: true,
      name: true,
      email: true,
      password: true,
      photoUrl: true,
      createdAt: true,
    },
  });
}

export async function createResponsible(data: {
  name: string;
  email: string;
  password: string;
  photoUrl?: string;
}): Promise<ResponsibleWithPassword> {
  return prisma.responsible.create({
    data,
    select: {
      id: true,
      name: true,
      email: true,
      password: true,
      photoUrl: true,
      createdAt: true,
    },
  });
}
