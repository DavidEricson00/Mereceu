import prisma from '@config/prisma.js';

import type { AuthRole } from '@/constants/auth.js';
import { FamilyRole } from '@/generated/prisma/client.js';
import {
  photoSelect,
  type StoredPhoto,
} from '@/repositories/file.repository.js';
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

export type FamilySummary = {
  id: string;
  name: string;
  inviteCode: string;
  createdAt: Date;
};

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
    imageUrl: string | null;
    active: boolean;
    createdAt: Date;
  }[];
};

export type AdministratorFamilyData = {
  id: string;
  name: string;
  createdAt: Date;
};

export async function create(data: CreateFamilyData): Promise<FamilyData> {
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

export async function findAllByUserId(
  userId: string,
  userRole: AuthRole,
): Promise<FamilySummary[]> {
  const where =
    userRole === 'RESPONSIBLE'
      ? {
          responsibles: {
            some: {
              responsibleId: userId,
            },
          },
        }
      : {
          children: {
            some: {
              childId: userId,
            },
          },
        };

  return prisma.family.findMany({
    where,
    select: {
      id: true,
      name: true,
      inviteCode: true,
      createdAt: true,
    },
  });
}

export async function findDetailsById(
  familyId: string,
): Promise<FamilyDetails | null> {
  const family = await prisma.family.findUnique({
    where: {
      id: familyId,
    },
    select: {
      id: true,
      name: true,
      inviteCode: true,
      createdAt: true,

      children: {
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

      rewards: {
        select: {
          id: true,
          name: true,
          description: true,
          type: true,
          costPoints: true,
          redemptionLimit: true,
          redeemedQuantity: true,
          active: true,
          createdAt: true,
        },
      },
    },
  });

  if (!family) {
    return null;
  }

  return {
    ...family,
    rewards: family.rewards.map((reward) => ({
      ...reward,
      imageUrl: null,
    })),
  };
}

export async function findById(familyId: string): Promise<FamilyData | null> {
  return prisma.family.findUnique({
    where: {
      id: familyId,
    },
    select: {
      id: true,
      name: true,
      inviteCode: true,
      createdAt: true,
    },
  });
}

export async function update(
  familyId: string,
  data: UpdateFamilyInput,
): Promise<FamilyData | null> {
  return prisma.family.update({
    where: {
      id: familyId,
    },
    data,
    select: {
      id: true,
      name: true,
      inviteCode: true,
      createdAt: true,
    },
  });
}

export async function remove(familyId: string): Promise<void> {
  await prisma.family.delete({
    where: {
      id: familyId,
    },
  });
}

export async function updateInviteCode(
  familyId: string,
  newInviteCode: string,
): Promise<FamilyData | null> {
  return prisma.family.update({
    where: {
      id: familyId,
    },
    data: {
      inviteCode: newInviteCode,
    },
    select: {
      id: true,
      name: true,
      inviteCode: true,
      createdAt: true,
    },
  });
}

export async function updateRole(
  familyId: string,
  responsibleId: string,
  newRole: FamilyRole,
): Promise<FamilyResponsibleData> {
  return prisma.familyResponsible.update({
    where: {
      familyId_responsibleId: {
        familyId,
        responsibleId,
      },
    },
    data: {
      role: newRole,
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

export async function countAdministrators(familyId: string): Promise<number> {
  return prisma.familyResponsible.count({
    where: {
      familyId,
      role: FamilyRole.ADMINISTRADOR,
    },
  });
}

export async function findByInviteCode(
  inviteCode: string,
): Promise<FamilyData | null> {
  return prisma.family.findUnique({
    where: {
      inviteCode,
    },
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

export async function addResponsible(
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

export async function removeResponsible(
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

export async function addChild(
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

export async function removeChild(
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

export async function findAdministratorFamilies(
  responsibleId: string,
): Promise<AdministratorFamilyData[]> {
  const links = await prisma.familyResponsible.findMany({
    where: {
      responsibleId,
      role: FamilyRole.ADMINISTRADOR,
    },
    select: {
      family: {
        select: {
          id: true,
          name: true,
          createdAt: true,
        },
      },
    },
  });

  return links.map(({ family }) => family);
}
