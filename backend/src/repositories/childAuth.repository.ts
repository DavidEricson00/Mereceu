import prisma from '../lib/prisma.js';
import type { Child } from '../generated/prisma/client.js';

export async function findByUsername(username: string) {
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

export async function findByLoginCode(loginCode: string): Promise<Child | null> {
  return prisma.child.findUnique({
    where: { loginCode },
  });
}

export async function create(data: {
  name: string;
  username: string;
  loginCode: string;
  photoUrl?: string;
}): Promise<Child> {
  return prisma.child.create({
    data,
  });
}