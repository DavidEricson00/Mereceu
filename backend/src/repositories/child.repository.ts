import prisma from '@config/prisma.js';

import type { Child } from '@/generated/prisma/client.js';

export type ChildWithLoginCode = {
  id: string;
  name: string;
  username: string;
  loginCode: string;
  photoUrl: string | null;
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
      createdAt: true,
    },
  });
}

export async function createChild(data: {
  name: string;
  username: string;
  loginCode: string;
  photoUrl?: string;
  recoveryEmail: string;
}): Promise<Child> {
  return prisma.child.create({
    data,
  });
}

export async function findById(id: string): Promise<Child | null> {
  return prisma.child.findUnique({
    where: { id },
  });
}

export async function listByFamily(
  familyId: string,
) {
  const links = await prisma.familyChild.findMany({
    where: { familyId },
    include: {
      child: true,
    },
  });

  return links.map((link) => link.child);
}
