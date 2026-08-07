import type { Child } from '../generated/prisma/client.js';
import prisma from '../lib/prisma.js';

export async function findByUsername(username: string): Promise<Child | null> {
  return prisma.child.findUnique({
    where: { username },
  });
}

export async function findByLoginCode(
  loginCode: string,
): Promise<Child | null> {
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
