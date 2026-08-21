import prisma from '@config/prisma.js';

import type { Child } from '@/generated/prisma/client.js';

export type ChildWithLoginCode = {
  id: string;
  name: string;
  username: string;
  loginCode: string;
  photoUrl: string | null;
  points: number;
  createdAt: Date;
};

export async function findChildByUsername(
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
      points: true,
      createdAt: true,
    },
  });
}

export async function findChildByLoginCode(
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
      points: true,
      createdAt: true,
    },
  });
}

export async function createChild(data: {
  name: string;
  username: string;
  loginCode: string;
  photoUrl?: string;
}): Promise<Child> {
  return prisma.child.create({
    data,
  });
}
