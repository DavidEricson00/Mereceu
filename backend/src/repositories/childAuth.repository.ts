import prisma from '../config/prisma.js';
import type { Child } from '../generated/prisma/client.js';

export async function findChildByUsername(username: string) {
  return prisma.child.findUnique({
    where: { username },
    select: {
      id: true,
      name: true,
      username: true,
      loginCode: true,
      photoUrl: true,
      points: true,
    },
  });
}

export async function findChildByLoginCode(loginCode: string) {
  return prisma.child.findUnique({
    where: { loginCode },
    select: {
      id: true,
      name: true,
      username: true,
      loginCode: true,
      photoUrl: true,
      points: true,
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
