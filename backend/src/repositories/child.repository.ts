import prisma from '@config/prisma.js';

import {
  photoSelect,
  type StoredPhoto,
} from '@/repositories/file.repository.js';

export type ChildWithLoginCode = {
  id: string;
  name: string;
  username: string;
  loginCode: string;
  photo: StoredPhoto;
  createdAt: Date;
  recoveryEmail: string;
};

export type UpdateChildData = {
  name?: string;
  username?: string;
  recoveryEmail?: string;
  photoFileId?: string;
};

export type ChildWithOutLoginCode = {
  id: string;
  name: string;
  username: string;
  photo: StoredPhoto;
  createdAt: Date;
  recoveryEmail: string;
};

export type ChildPublic = {
  id: string;
  name: string;
  username: string;
  photo: StoredPhoto;
  createdAt: Date;
};

export async function findById(
  id: string,
): Promise<ChildWithOutLoginCode | null> {
  return prisma.child.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      username: true,
      photo: photoSelect,
      createdAt: true,
      recoveryEmail: true,
    },
  });
}

export async function findPublicById(
  id: string,
): Promise<ChildPublic | null> {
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

export async function create(data: {
  name: string;
  username: string;
  loginCode: string;
  recoveryEmail: string;
  photoFileId?: string;
}): Promise<ChildWithLoginCode> {
  return prisma.child.create({
    data,
    select: {
      id: true,
      name: true,
      username: true,
      loginCode: true,
      photo: photoSelect,
      createdAt: true,
      recoveryEmail: true,
    },
  });
}

export async function update(
  id: string,
  data: UpdateChildData,
): Promise<ChildWithOutLoginCode> {
  return prisma.child.update({
    where: { id },
    data,
    select: {
      id: true,
      name: true,
      username: true,
      photo: photoSelect,
      createdAt: true,
      recoveryEmail: true,
    },
  });
}

export async function remove(id: string): Promise<void> {
  await prisma.child.delete({
    where: { id },
  });
}

export async function findByUsername(
  username: string,
): Promise<ChildWithLoginCode | null> {
  return prisma.child.findUnique({
    where: { username },
    select: {
      id: true,
      name: true,
      username: true,
      loginCode: true,
      photo: photoSelect,
      createdAt: true,
      recoveryEmail: true,
    },
  });
}

export async function findPublicByUsername(
  username: string,
): Promise<ChildPublic | null> {
  return prisma.child.findUnique({
    where: { username },
    select: {
      id: true,
      name: true,
      username: true,
      photo: photoSelect,
      createdAt: true,
    },
  });
}

export async function findByLoginCode(
  loginCode: string,
): Promise<ChildWithLoginCode | null> {
  return prisma.child.findUnique({
    where: { loginCode },
    select: {
      id: true,
      name: true,
      username: true,
      loginCode: true,
      photo: photoSelect,
      createdAt: true,
      recoveryEmail: true,
    },
  });
}

export async function updateLoginCode(
  id: string,
  newLoginCode: string,
): Promise<ChildWithLoginCode> {
  return prisma.child.update({
    where: { id },
    data: { loginCode: newLoginCode },
    select: {
      id: true,
      name: true,
      username: true,
      loginCode: true,
      photo: photoSelect,
      createdAt: true,
      recoveryEmail: true,
    },
  });
}
