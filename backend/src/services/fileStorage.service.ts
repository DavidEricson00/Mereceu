import { randomUUID } from 'node:crypto';

import {
  DeleteObjectCommand,
  PutObjectCommand,
  GetObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

import { s3Client, s3PublicClient, storageConfig } from '@/config/storage.js';
import { ERROR_CODES } from '@/constants/error-codes.js';
import { HTTP_STATUS } from '@/constants/http-status.js';
import {
  EXTENSION_BY_MIME_TYPE,
  type StorageFolder,
} from '@/constants/storage.js';
import { AppError } from '@/errors/app-error.js';

export class FileStorageService {
  async upload(
    file: Buffer,
    mimeType: string,
    folder: StorageFolder,
  ): Promise<{ storageKey: string; size: number }> {
    const extension = EXTENSION_BY_MIME_TYPE[mimeType];
    const fileName = extension ? `${randomUUID()}.${extension}` : randomUUID();
    const storageKey = `${folder}/${fileName}`;

    try {
      await s3Client.send(
        new PutObjectCommand({
          Bucket: storageConfig.bucket,
          Key: storageKey,
          Body: file,
          ContentType: mimeType,
          ContentLength: file.length,
        }),
      );
    } catch {
      throw new AppError(
        HTTP_STATUS.SERVICE_UNAVAILABLE,
        ERROR_CODES.SERVICE_UNAVAILABLE,
        'Não foi possível armazenar o arquivo. Tente novamente.',
      );
    }

    return { storageKey, size: file.length };
  }

  async delete(storageKey: string): Promise<void> {
    try {
      await s3Client.send(
        new DeleteObjectCommand({
          Bucket: storageConfig.bucket,
          Key: storageKey,
        }),
      );
    } catch {
      throw new AppError(
        HTTP_STATUS.SERVICE_UNAVAILABLE,
        ERROR_CODES.SERVICE_UNAVAILABLE,
        'Não foi possível excluir o arquivo do armazenamento.',
      );
    }
  }

  async getUrl(storageKey: string, expiresInSeconds = 3600): Promise<string> {
    return getSignedUrl(
      s3PublicClient,
      new GetObjectCommand({ Bucket: storageConfig.bucket, Key: storageKey }),
      { expiresIn: expiresInSeconds },
    );
  }
}

export const fileStorageService = new FileStorageService();
