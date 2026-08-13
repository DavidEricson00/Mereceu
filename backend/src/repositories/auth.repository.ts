import prisma from '@config/prisma.js';

export async function findChildById(id: string) {
  return prisma.child.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      username: true,
      photoUrl: true,
      points: true,
      createdAt: true,
    },
  });
}

export async function findResponsibleById(id: string) {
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

