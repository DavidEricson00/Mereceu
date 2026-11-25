import prisma from '@config/prisma.js';

import type { TaskCategory, TaskStatus } from '@/generated/prisma/enums.js';
import {
  photoSelect,
  type StoredFile,
  type StoredPhoto,
} from '@/repositories/file.repository.js';

export type TaskLibraryImage = {
  id: string;
  name: string;
  file: StoredFile;
};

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
  libraryImage: TaskLibraryImage | null;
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
  libraryImageId?: string;
};

export type UpdateTaskData = {
  title?: string;
  description?: string | null;
  category?: TaskCategory;
  points?: number;
  dueDate?: Date | null;
  requiredProof?: boolean;
  status?: TaskStatus;
  imageFileId?: string | null;
  libraryImageId?: string | null;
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
  libraryImage: {
    select: {
      id: true,
      name: true,
      file: photoSelect,
    },
  },
} as const;

export async function findById(id: string): Promise<Task | null> {
  return prisma.task.findUnique({
    where: { id },
    select: taskSelect,
  });
}

export async function libraryImageExists(id: string): Promise<boolean> {
  const libraryImage = await prisma.libraryImage.findUnique({
    where: { id },
    select: { id: true },
  });

  return libraryImage !== null;
}

export async function create(data: CreateTaskData): Promise<Task> {
  return prisma.task.create({
    data,
    select: taskSelect,
  });
}

export async function update(id: string, data: UpdateTaskData): Promise<Task> {
  return prisma.task.update({
    where: { id },
    data,
    select: taskSelect,
  });
}

export async function remove(id: string): Promise<void> {
  await prisma.task.delete({
    where: { id },
  });
}
