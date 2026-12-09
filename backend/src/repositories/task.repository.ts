import prisma from '@config/prisma.js';

import { TaskStatus, type TaskCategory } from '@/generated/prisma/enums.js';
import {
  photoSelect,
  type StoredPhoto,
} from '@/repositories/file.repository.js';

export type Task = {
  id: string;
  familyId: string;
  title: string;
  description: string | null;
  category: TaskCategory;
  points: number;
  dueDate: Date | null;
  requiredProof: boolean;
  status: TaskStatus;
  createdAt: Date;
  image: StoredPhoto;
};

export type CreateTaskData = {
  familyId: string;
  title: string;
  description?: string | null;
  category: TaskCategory;
  points: number;
  dueDate?: Date | null;
  requiredProof?: boolean;
  imageFileId?: string;
};

export type UpdateTaskData = {
  title?: string;
  description?: string | null;
  category?: TaskCategory;
  points?: number;
  dueDate?: Date | null;
  requiredProof?: boolean;
  imageFileId?: string | null;
};

export type FindTasksFilters = {
  status?: TaskStatus;
  category?: TaskCategory;
};

const taskSelect = {
  id: true,
  familyId: true,
  title: true,
  description: true,
  category: true,
  points: true,
  dueDate: true,
  requiredProof: true,
  status: true,
  createdAt: true,
  image: photoSelect,
} as const;

export async function findManyInFamily(
  familyId: string,
  filters: FindTasksFilters = {},
): Promise<Task[]> {
  return prisma.task.findMany({
    where: {
      familyId,
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.category ? { category: filters.category } : {}),
    },
    select: taskSelect,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  });
}

export async function findByIdInFamily(
  familyId: string,
  taskId: string,
): Promise<Task | null> {
  return prisma.task.findFirst({
    where: { id: taskId, familyId },
    select: taskSelect,
  });
}

export async function create(data: CreateTaskData): Promise<Task> {
  return prisma.task.create({
    data,
    select: taskSelect,
  });
}

export async function update(
  familyId: string,
  taskId: string,
  data: UpdateTaskData,
): Promise<Task> {
  return prisma.task.update({
    where: { id: taskId, familyId },
    data,
    select: taskSelect,
  });
}

export async function reopenIfClosed(
  familyId: string,
  taskId: string,
): Promise<Task | null> {
  return prisma.$transaction(async (tx) => {
    const updated = await tx.task.updateMany({
      where: {
        id: taskId,
        familyId,
        status: TaskStatus.FECHADA,
      },
      data: {
        status: TaskStatus.ABERTA,
      },
    });

    if (updated.count === 0) {
      return null;
    }

    return tx.task.findUniqueOrThrow({
      where: { id: taskId },
      select: taskSelect,
    });
  });
}

export async function remove(familyId: string, taskId: string): Promise<void> {
  await prisma.task.delete({
    where: { id: taskId, familyId },
  });
}

export async function findImagesByFamilyId(
  familyId: string,
): Promise<NonNullable<StoredPhoto>[]> {
  const tasks = await prisma.task.findMany({
    where: { familyId, imageFileId: { not: null } },
    select: { image: photoSelect },
  });

  return tasks.flatMap(({ image }) => (image ? [image] : []));
}

export async function findProofFilesByTaskId(
  taskId: string,
): Promise<NonNullable<StoredPhoto>[]> {
  const completions = await prisma.taskCompletion.findMany({
    where: { taskId, proofFileId: { not: null } },
    select: { proof: photoSelect },
  });

  return completions.flatMap(({ proof }) => (proof ? [proof] : []));
}

export async function findProofFilesByFamilyId(
  familyId: string,
): Promise<NonNullable<StoredPhoto>[]> {
  const completions = await prisma.taskCompletion.findMany({
    where: { familyId, proofFileId: { not: null } },
    select: { proof: photoSelect },
  });

  return completions.flatMap(({ proof }) => (proof ? [proof] : []));
}
