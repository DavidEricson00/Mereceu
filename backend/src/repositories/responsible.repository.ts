import prisma from '@config/prisma.js';

import {
  photoSelect,
  type StoredPhoto,
} from '@/repositories/file.repository.js';

export type ResponsibleWithOutPassword = {
  id: string;
  name: string;
  email: string;
  photo: StoredPhoto;
  createdAt: Date;
};

export type ResponsibleWithPassword = {
  id: string;
  name: string;
  email: string;
  password: string;
  photo: StoredPhoto;
  createdAt: Date;
};

export type UpdateResponsibleData = {
  name?: string;
  email?: string;
  photoFileId?: string;
};

const responsibleSelect = {
  id: true,
  name: true,
  email: true,
  photo: photoSelect,
  createdAt: true,
} as const;

const responsibleWithPasswordSelect = {
  ...responsibleSelect,
  password: true,
} as const;

export async function findById(
  id: string,
): Promise<ResponsibleWithOutPassword | null> {
  return prisma.responsible.findUnique({
    where: { id },
    select: responsibleSelect,
  });
}

export async function update(
  id: string,
  data: UpdateResponsibleData,
): Promise<ResponsibleWithOutPassword> {
  return prisma.responsible.update({
    where: { id },
    data,
    select: responsibleSelect,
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
    select: responsibleWithPasswordSelect,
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
