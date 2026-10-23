import prisma from '@config/prisma.js';

import {
  photoSelect,
} from '@/repositories/file.repository.js';

export async function findChildById(id: string) {
  return prisma.child.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      username: true,
      photo: photoSelect,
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
      photo: photoSelect,
      createdAt: true,
    },
  });
}
