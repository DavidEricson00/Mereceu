import prisma from '@config/prisma.js';

export type ResponsibleWithPassword = {
  id: string;
  name: string;
  email: string;
  password: string;
  photoUrl: string | null;
  createdAt: Date;
};

export type ResponsibleWithOutPassword = {
  id: string;
  name: string;
  email: string;
  photoUrl: string | null;
  createdAt: Date;
};

export async function findByEmail(
  email: string,
): Promise<ResponsibleWithPassword | null> {
  return prisma.responsible.findUnique({
    where: { email },
    select: {
      id: true,
      name: true,
      email: true,
      photoUrl: true,
      password: true,
      createdAt: true,
    },
  });
}

export async function create(data: {
  name: string;
  email: string;
  password: string;
  photoUrl?: string;
}): Promise<ResponsibleWithOutPassword> {
  return prisma.responsible.create({
    data,
    select: {
      id: true,
      name: true,
      email: true,
      photoUrl: true,
      createdAt: true,
    },
  });
}
