import prisma from '@config/prisma.js';

export type ChildWithLoginCode = {
  id: string;
  name: string;
  username: string;
  loginCode: string;
  photoUrl?: string | null;
  createdAt: Date;
  recoveryEmail: string;
};

export type UpdateChildData = {
  name?: string;
  username?: string;
  recoveryEmail?: string;
};

export type ChildWithOutLoginCode = {
  id: string;
  name: string;
  username: string;
  photoUrl?: string | null;
  createdAt: Date;
  recoveryEmail: string;
};

export type ChildPublic = {
  id: string;
  name: string;
  username: string;
  photoUrl?: string | null;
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
      photoUrl: true,
      createdAt: true,
      recoveryEmail: true,
    },
  });
}

export async function findPublicById(id: string): Promise<ChildPublic | null> {
  return prisma.child.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      username: true,
      photoUrl: true,
      createdAt: true,
    },
  });
}

export async function create(data: {
  name: string;
  username: string;
  loginCode: string;
  photoUrl?: string;
  recoveryEmail: string;
}): Promise<ChildWithLoginCode> {
  return prisma.child.create({
    data,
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
      photoUrl: true,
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
      photoUrl: true,
      createdAt: true,
      recoveryEmail: true,
    },
  });
}

export async function findPublicByUsername(
  username: string,
): Promise<ChildPublic | null> {
  return prisma.child.findUnique({
    where: {
      username,
    },
    select: {
      id: true,
      name: true,
      username: true,
      photoUrl: true,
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
      photoUrl: true,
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
      photoUrl: true,
      createdAt: true,
      recoveryEmail: true,
    },
  });
}
