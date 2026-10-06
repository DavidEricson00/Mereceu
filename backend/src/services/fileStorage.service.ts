import { randomUUID } from "node:crypto";
import { Readable } from "node:stream";

import { minioClient, storageConfig } from "@/config/storage.js";

export class FileStorageService {
  async upload(
    file: Buffer,
    mimeType: string,
    originalName: string,
  ): Promise<{ storageKey: string; size: number }> {
    const extension = originalName.split('.').pop();
    const storageKey = extension
      ? `${randomUUID()}.${extension}`
      : `${randomUUID()}`;

    await minioClient.putObject(
      storageConfig.bucket,
      storageKey,
      Readable.from(file),
      file.length,
      {
        'Content-Type': mimeType,
      }
    );

    return { storageKey, size: file.length };
  }

  async delete(storageKey: string): Promise<void> {
    await minioClient.removeObject(storageConfig.bucket, storageKey);
  }
}

export const fileStorageService = new FileStorageService();
