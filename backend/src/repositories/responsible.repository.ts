import prisma from '@config/prisma.js';

export type ResponsibleWithOutPassword = {
  id: string;
  name: string;
  email: string;
  photoUrl: string | null;
  createdAt: Date;
};

export type ResponsibleWithPassword = {
  id: string;
  name: string;
  email: string;
  password: string;
  photoUrl: string | null;
  createdAt: Date;
};

export type UpdateResponsibleData = {
  name?: string;
  email?: string;
};

export async function findById(id: string) {
  return prisma.responsible.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      photoUrl: true,
      createdAt: true,
    },
  });
}

export async function update(
  id: string,
  data: UpdateResponsibleData,
): Promise<ResponsibleWithOutPassword> {
  return prisma.responsible.update({
    where: { id },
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

export async function remove(id: string): Promise<void> {
  await prisma.responsible.delete({
    where: { id },
  });
}

export async function findResponsibleByIdWithPassword(
  id: string,
): Promise<ResponsibleWithPassword | null> {
  return prisma.responsible.findUnique({
    where: { id },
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

export async function updatePassword(
  id: string,
  password: string,
): Promise<void> {
  await prisma.responsible.update({
    where: { id },
    data: { password },
  });
}
