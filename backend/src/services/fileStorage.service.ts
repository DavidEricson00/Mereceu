import { randomUUID } from 'node:crypto';

import { DeleteObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';

import { s3Client, storageConfig } from '@/config/storage.js';

export class FileStorageService {
  async upload(
    file: Buffer,
    mimeType: string,
    originalName: string,
  ): Promise<{ storageKey: string; size: number }> {
    const extension = originalName.split('.').pop();
    const storageKey = extension
      ? `${randomUUID()}.${extension}`
      : randomUUID();

    await s3Client.send(
      new PutObjectCommand({
        Bucket: storageConfig.bucket,
        Key: storageKey,
        Body: file,
        ContentType: mimeType,
        ContentLength: file.length,
      }),
    );

    return { storageKey, size: file.length };
  }

  async delete(storageKey: string): Promise<void> {
    await s3Client.send(
      new DeleteObjectCommand({
        Bucket: storageConfig.bucket,
        Key: storageKey,
      }),
    );
  }
}

export const fileStorageService = new FileStorageService();
