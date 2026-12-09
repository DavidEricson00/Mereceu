import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { PutObjectCommand } from '@aws-sdk/client-s3';

import prisma from '../../src/config/prisma.js';
import {
  ensureBucket,
  s3Client,
  storageConfig,
} from '../../src/config/storage.js';
import type { StorageFolder } from '../../src/constants/storage.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const IMAGES_DIR = path.resolve(__dirname, 'images');

const MIME_BY_EXT: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

export async function seedImageFile(
  fileName: string,
  folder: StorageFolder,
): Promise<string> {
  const filePath = path.join(IMAGES_DIR, fileName);
  const buffer = await readFile(filePath);
  const ext = path.extname(fileName).toLowerCase();
  const mimeType = MIME_BY_EXT[ext] ?? 'image/png';
  const storageKey = `${folder}/seed-${fileName}`;

  await ensureBucket();

  await s3Client.send(
    new PutObjectCommand({
      Bucket: storageConfig.bucket,
      Key: storageKey,
      Body: buffer,
      ContentType: mimeType,
      ContentLength: buffer.length,
    }),
  );

  const file = await prisma.file.upsert({
    where: { storageKey },
    create: {
      storageKey,
      originalName: fileName,
      mimeType,
      size: buffer.length,
    },
    update: {
      originalName: fileName,
      mimeType,
      size: buffer.length,
    },
    select: { id: true },
  });

  return file.id;
}
