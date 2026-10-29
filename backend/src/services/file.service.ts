import { logger } from '@config/logger.js';

import type { StorageFolder } from '@/constants/storage.js';
import {
  create as createFile,
  remove as removeFile,
  type StoredFile,
  type StoredPhoto,
} from '@/repositories/file.repository.js';
import { fileStorageService } from '@/services/fileStorage.service.js';

export async function saveFile(
  file: Express.Multer.File,
  folder: StorageFolder,
): Promise<StoredFile> {
  const { storageKey, size } = await fileStorageService.upload(
    file.buffer,
    file.mimetype,
    folder,
  );

  try {
    return await createFile({
      storageKey,
      originalName: file.originalname,
      mimeType: file.mimetype,
      size,
    });
  } catch (error) {
    await discardStorageObject(storageKey);
    throw error;
  }
}

async function discardStorageObject(storageKey: string): Promise<void> {
  try {
    await fileStorageService.delete(storageKey);
  } catch {
    // pass
  }
}

export async function discardFile(file: StoredFile): Promise<void> {
  try {
    await removeFile(file.id);
    await fileStorageService.delete(file.storageKey);
  } catch (error) {
    logger.error(
      {
        err: error,
        fileId: file.id,
        storageKey: file.storageKey,
      },
      'Falha ao descartar arquivo',
    );
  }
}

export async function resolvePhotoUrl(
  photo: StoredPhoto,
): Promise<string | null> {
  return photo ? fileStorageService.getUrl(photo.storageKey) : null;
}

export async function withPhotoUrl<T extends { photo: StoredPhoto }>(
  entity: T,
) {
  const { photo, ...rest } = entity;

  return { ...rest, photoUrl: await resolvePhotoUrl(photo) };
}

export async function withImageUrl<T extends { image: StoredPhoto }>(
  entity: T,
) {
  const { image, ...rest } = entity;

  return { ...rest, imageUrl: await resolvePhotoUrl(image) };
}
