import prisma from '@config/prisma.js';

import type {
  Family,
  FamilyResponsible,
  FamilyChild,
} from '../generated/prisma/client.js';

export async function create(data: {
  name: string;
  inviteCode: string;
}): Promise<Family> {
  return prisma.family.create({
    data,
  });
}

export async function findById(id: string): Promise<Family | null> {
  return prisma.family.findUnique({
    where: { id },
  });
}

export async function findFamilyByInviteCode(
  inviteCode: string,
): Promise<Family | null> {
  return prisma.family.findUnique({
    where: { inviteCode },
  });
}

export async function findResponsibleLink(
  familyId: string,
  responsibleId: string,
): Promise<FamilyResponsible | null> {
  return prisma.familyResponsible.findUnique({
    where: {
      familyId_responsibleId: { familyId, responsibleId },
    },
  });
}

export async function addResponsibleToFamily(
  familyId: string,
  responsibleId: string,
): Promise<FamilyResponsible> {
  return prisma.familyResponsible.create({
    data: { familyId, responsibleId },
  });
}

export async function addChildToFamily(
  familyId: string,
  childId: string,
): Promise<FamilyChild> {
  return prisma.familyChild.create({
    data: { familyId, childId },
  });
}

export async function removeResponsibleFromFamily(
  familyId: string,
  responsibleId: string,
): Promise<void> {
  await prisma.familyResponsible.delete({
    where: {
      familyId_responsibleId: { familyId, responsibleId },
    },
  });
}

export async function removeChildFromFamily(
  familyId: string,
  childId: string,
): Promise<void> {
  await prisma.familyChild.delete({
    where: {
      familyId_childId: { familyId, childId },
    },
  });
}

export async function findChildLink(
  familyId: string,
  childId: string,
): Promise<FamilyChild | null> {
  return prisma.familyChild.findUnique({
    where: {
      familyId_childId: { familyId, childId },
    },
  });
}

export async function listChildrenByFamily(familyId: string) {
  const vinculos = await prisma.familyChild.findMany({
    where: { familyId },
    include: { child: true },
  });

  return vinculos.map((vinculo) => vinculo.child);
}
