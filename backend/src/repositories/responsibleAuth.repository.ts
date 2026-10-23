import prisma from '@config/prisma.js';

import {
  photoSelect,
  type StoredPhoto,
} from '@/repositories/file.repository.js';

export type ResponsibleWithPassword = {
  id: string;
  name: string;
  email: string;
  password: string;
  photo: StoredPhoto;
  createdAt: Date;
};

export type ResponsibleWithOutPassword = {
  id: string;
  name: string;
  email: string;
  photo: StoredPhoto;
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
      photo: photoSelect,
      password: true,
      createdAt: true,
    },
  });
}

export async function create(data: {
  name: string;
  email: string;
  password: string;
  photoFileId?: string;
}): Promise<ResponsibleWithOutPassword> {
  return prisma.responsible.create({
    data,
    select: {
      id: true,
      name: true,
      email: true,
      photo: photoSelect,
      createdAt: true,
    },
  });
}
