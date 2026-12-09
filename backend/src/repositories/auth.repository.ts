import prisma from '@config/prisma.js';

import { photoSelect } from '@/repositories/file.repository.js';

const childSelect = {
  id: true,
  name: true,
  username: true,
  photo: photoSelect,
  createdAt: true,
} as const;

const responsibleSelect = {
  id: true,
  name: true,
  email: true,
  photo: photoSelect,
  createdAt: true,
} as const;

export async function findChildById(id: string) {
  return prisma.child.findUnique({
    where: { id },
    select: childSelect,
  });
}

export async function findResponsibleById(id: string) {
  return prisma.responsible.findUnique({
    where: { id },
    select: responsibleSelect,
  });
}
