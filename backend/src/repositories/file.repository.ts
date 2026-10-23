import prisma from '@config/prisma.js';

export type StoredFile = { id: string; storageKey: string };
export type StoredPhoto = StoredFile | null;

export const photoSelect = { select: { id: true, storageKey: true } } as const;

export async function create(data: {
  storageKey: string;
  originalName: string;
  mimeType: string;
  size: number;
}): Promise<StoredFile> {
  return prisma.file.create({
    data,
    select: { id: true, storageKey: true },
  });
}

export async function remove(id: string): Promise<void> {
  await prisma.file.delete({ where: { id } });
}
