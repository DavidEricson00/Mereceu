import prisma from '@config/prisma.js';

import {
  FamilyRole,
} from '@/generated/prisma/client.js';

export type FamilyData = {
  id: string;
  name: string;
  inviteCode: string;
  createdAt: Date;
};

export type CreateFamilyData = {
  name: string;
  inviteCode: string;
};

export type FamilyResponsibleData = {
  id: string;
  familyId: string;
  responsibleId: string;
  role: 'ADMINISTRADOR' | 'RESPONSAVEL';
  createdAt: Date;
};

export type FamilyChildData = {
  id: string;
  familyId: string;
  childId: string;
  points: number;
  createdAt: Date;
};

export async function create(
  data: CreateFamilyData,
): Promise<FamilyData> {
  return prisma.family.create({
    data,
    select: {
      id: true,
      name: true,
      inviteCode: true,
      createdAt: true,
    },
  });
}

export async function findById(
  id: string,
): Promise<FamilyData | null> {
  return prisma.family.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      inviteCode: true,
      createdAt: true,
    },
  });
}

export async function findByInviteCode(
  inviteCode: string,
): Promise<FamilyData | null> {
  return prisma.family.findUnique({
    where: { inviteCode },
    select: {
      id: true,
      name: true,
      inviteCode: true,
      createdAt: true,
    },
  });
}

export async function findResponsibleLink(
  familyId: string,
  responsibleId: string,
): Promise<FamilyResponsibleData | null> {
  return prisma.familyResponsible.findUnique({
    where: {
      familyId_responsibleId: {
        familyId,
        responsibleId,
      },
    },
    select: {
      id: true,
      familyId: true,
      responsibleId: true,
      role: true,
      createdAt: true,
    },
  });
}

export async function addResponsibleToFamily(
  familyId: string,
  responsibleId: string,
  role: FamilyRole = FamilyRole.RESPONSAVEL,
): Promise<FamilyResponsibleData> {
  return prisma.familyResponsible.create({
    data: {
      familyId,
      responsibleId,
      role,
    },
    select: {
      id: true,
      familyId: true,
      responsibleId: true,
      role: true,
      createdAt: true,
    },
  });
}

export async function removeResponsibleFromFamily(
  familyId: string,
  responsibleId: string,
): Promise<void> {
  await prisma.familyResponsible.delete({
    where: {
      familyId_responsibleId: {
        familyId,
        responsibleId,
      },
    },
  });
}

export async function findChildLink(
  familyId: string,
  childId: string,
): Promise<FamilyChildData | null> {
  return prisma.familyChild.findUnique({
    where: {
      familyId_childId: {
        familyId,
        childId,
      },
    },
    select: {
      id: true,
      familyId: true,
      childId: true,
      points: true,
      createdAt: true,
    },
  });
}

export async function addChildToFamily(
  familyId: string,
  childId: string,
): Promise<FamilyChildData> {
  return prisma.familyChild.create({
    data: {
      familyId,
      childId,
    },
    select: {
      id: true,
      familyId: true,
      childId: true,
      points: true,
      createdAt: true,
    },
  });
}

export async function removeChildFromFamily(
  familyId: string,
  childId: string,
): Promise<void> {
  await prisma.familyChild.delete({
    where: {
      familyId_childId: {
        familyId,
        childId,
      },
    },
  });
}
