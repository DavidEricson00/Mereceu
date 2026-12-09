import prisma from '@config/prisma.js';

import { AUTH_ROLES, type AuthRole } from '@/constants/auth.js';
import { FamilyRole } from '@/generated/prisma/client.js';
import {
  photoSelect,
  type StoredPhoto,
} from '@/repositories/file.repository.js';
import type { ChildPointsResponse } from '@/validations/family/points-response.schema.js';
import type { UpdateFamilyInput } from '@/validations/family/update.schema.js';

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
  role: FamilyRole;
  createdAt: Date;
};

export type FamilyChildData = {
  id: string;
  familyId: string;
  childId: string;
  points: number;
  createdAt: Date;
};

export type FamilySummary = FamilyData;

export type FamilyDetails = {
  id: string;
  name: string;
  inviteCode: string;
  createdAt: Date;
  children: {
    id: string;
    childId: string;
    points: number;
    createdAt: Date;
    child: {
      id: string;
      name: string;
      username: string;
      photo: StoredPhoto;
    };
  }[];
  responsibles: {
    id: string;
    responsibleId: string;
    role: FamilyRole;
    createdAt: Date;
    responsible: {
      id: string;
      name: string;
      photo: StoredPhoto;
    };
  }[];
  tasks: {
    id: string;
    title: string;
    description: string | null;
    category: string;
    points: number;
    dueDate: Date | null;
    requiredProof: boolean;
    status: string;
    createdAt: Date;
  }[];
  rewards: {
    id: string;
    name: string;
    description: string | null;
    type: string;
    costPoints: number;
    redemptionLimit: number | null;
    redeemedQuantity: number;
    image: StoredPhoto;
    active: boolean;
    createdAt: Date;
  }[];
};

export type AdministratorFamilyData = {
  id: string;
  name: string;
  createdAt: Date;
};

const familySelect = {
  id: true,
  name: true,
  inviteCode: true,
  createdAt: true,
} as const;

const familyResponsibleSelect = {
  id: true,
  familyId: true,
  responsibleId: true,
  role: true,
  createdAt: true,
} as const;

const familyChildSelect = {
  id: true,
  familyId: true,
  childId: true,
  points: true,
  createdAt: true,
} as const;

const administratorFamilySelect = {
  id: true,
  name: true,
  createdAt: true,
} as const;

// As recompensas ficam fora deste select de propósito: o filtro de
// visibilidade depende de quem consulta e é montado em buildFamilyDetailsSelect.
const familyDetailsSelect = {
  ...familySelect,

  children: {
    where: { leftAt: null },
    select: {
      id: true,
      childId: true,
      points: true,
      createdAt: true,
      child: {
        select: {
          id: true,
          name: true,
          username: true,
          photo: photoSelect,
        },
      },
    },
  },

  responsibles: {
    select: {
      id: true,
      responsibleId: true,
      role: true,
      createdAt: true,
      responsible: {
        select: {
          id: true,
          name: true,
          photo: photoSelect,
        },
      },
    },
  },

  tasks: {
    select: {
      id: true,
      title: true,
      description: true,
      category: true,
      points: true,
      dueDate: true,
      requiredProof: true,
      status: true,
      createdAt: true,
    },
  },
} as const;

const rewardDetailsSelect = {
  id: true,
  name: true,
  description: true,
  type: true,
  costPoints: true,
  redemptionLimit: true,
  redeemedQuantity: true,
  active: true,
  createdAt: true,
  image: photoSelect,
} as const;

// Criança só enxerga recompensa ativa; responsável enxerga todas.
// O filtro é aplicado na query, não depois, no service.
function buildFamilyDetailsSelect(userRole: AuthRole) {
  return {
    ...familyDetailsSelect,
    rewards: {
      where: userRole === AUTH_ROLES.CHILD ? { active: true } : {},
      select: rewardDetailsSelect,
    },
  } as const;
}

export async function create(data: CreateFamilyData): Promise<FamilyData> {
  return prisma.family.create({
    data,
    select: familySelect,
  });
}

export async function findAllByUserId(
  userId: string,
  userRole: AuthRole,
): Promise<FamilySummary[]> {
  const where =
    userRole === 'RESPONSIBLE'
      ? { responsibles: { some: { responsibleId: userId } } }
      : { children: { some: { childId: userId, leftAt: null } } };

  return prisma.family.findMany({
    where,
    select: familySelect,
  });
}

export async function findDetailsById(
  familyId: string,
  userRole: AuthRole,
): Promise<FamilyDetails | null> {
  return prisma.family.findUnique({
    where: { id: familyId },
    select: buildFamilyDetailsSelect(userRole),
  });
}

export async function findById(familyId: string): Promise<FamilyData | null> {
  return prisma.family.findUnique({
    where: { id: familyId },
    select: familySelect,
  });
}

export async function findByInviteCode(
  inviteCode: string,
): Promise<FamilyData | null> {
  return prisma.family.findUnique({
    where: { inviteCode },
    select: familySelect,
  });
}

export async function update(
  familyId: string,
  data: UpdateFamilyInput,
): Promise<FamilyData | null> {
  return prisma.family.update({
    where: { id: familyId },
    data,
    select: familySelect,
  });
}

export async function updateInviteCode(
  familyId: string,
  newInviteCode: string,
): Promise<FamilyData | null> {
  return prisma.family.update({
    where: { id: familyId },
    data: { inviteCode: newInviteCode },
    select: familySelect,
  });
}

export async function remove(familyId: string): Promise<void> {
  await prisma.family.delete({
    where: { id: familyId },
  });
}

export async function findResponsibleLink(
  familyId: string,
  responsibleId: string,
): Promise<FamilyResponsibleData | null> {
  return prisma.familyResponsible.findUnique({
    where: { familyId_responsibleId: { familyId, responsibleId } },
    select: familyResponsibleSelect,
  });
}

export async function addResponsible(
  familyId: string,
  responsibleId: string,
  role: FamilyRole = FamilyRole.RESPONSAVEL,
): Promise<FamilyResponsibleData> {
  return prisma.familyResponsible.create({
    data: { familyId, responsibleId, role },
    select: familyResponsibleSelect,
  });
}

export async function updateRole(
  familyId: string,
  responsibleId: string,
  newRole: FamilyRole,
): Promise<FamilyResponsibleData> {
  return prisma.familyResponsible.update({
    where: { familyId_responsibleId: { familyId, responsibleId } },
    data: { role: newRole },
    select: familyResponsibleSelect,
  });
}

export async function removeResponsible(
  familyId: string,
  responsibleId: string,
): Promise<void> {
  await prisma.familyResponsible.delete({
    where: { familyId_responsibleId: { familyId, responsibleId } },
  });
}

export async function countAdministrators(familyId: string): Promise<number> {
  return prisma.familyResponsible.count({
    where: { familyId, role: FamilyRole.ADMINISTRADOR },
  });
}

export async function findChildPoints(
  familyId: string,
  childId: string,
): Promise<ChildPointsResponse | null> {
  return prisma.familyChild.findFirst({
    where: { familyId, childId, leftAt: null },
    select: {
      childId: true,
      familyId: true,
      points: true,
    },
  });
}

export async function findChildLink(
  familyId: string,
  childId: string,
): Promise<FamilyChildData | null> {
  return prisma.familyChild.findFirst({
    where: { familyId, childId, leftAt: null },
    select: familyChildSelect,
  });
}

export async function addChild(
  familyId: string,
  childId: string,
): Promise<FamilyChildData> {
  return prisma.familyChild.upsert({
    where: { familyId_childId: { familyId, childId } },
    create: { familyId, childId },
    update: { leftAt: null },
    select: familyChildSelect,
  });
}

export async function removeChild(
  familyId: string,
  childId: string,
): Promise<void> {
  await prisma.familyChild.update({
    where: { familyId_childId: { familyId, childId } },
    data: { leftAt: new Date() },
  });
}

export async function findAdministratorFamilies(
  responsibleId: string,
): Promise<AdministratorFamilyData[]> {
  const links = await prisma.familyResponsible.findMany({
    where: { responsibleId, role: FamilyRole.ADMINISTRADOR },
    select: { family: { select: administratorFamilySelect } },
  });

  return links.map(({ family }) => family);
}
