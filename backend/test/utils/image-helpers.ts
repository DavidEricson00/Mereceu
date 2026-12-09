import {
  DeleteObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
} from '@aws-sdk/client-s3';

import { s3Client, storageConfig } from '../../src/config/storage.js';

// 1x1 Transparent PNG (68 bytes)
export const VALID_PNG_BUFFER = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

// 1x1 JPEG (141 bytes)
export const VALID_JPEG_BUFFER = Buffer.from(
  '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=',
  'base64',
);

// 1x1 WebP (40 bytes)
export const VALID_WEBP_BUFFER = Buffer.from(
  'UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA=',
  'base64',
);

// Invalid image file buffer (plain text)
export const INVALID_FORMAT_BUFFER = Buffer.from(
  'conteudo de texto nao imagem',
);

// Buffer exceeding the 5 MB limit (5 MB + 1024 bytes)
export const OVERSIZED_IMAGE_BUFFER = Buffer.alloc(
  5 * 1024 * 1024 + 1024,
  0xff,
);

export async function checkS3ObjectExists(
  storageKey: string,
): Promise<boolean> {
  try {
    await s3Client.send(
      new HeadObjectCommand({
        Bucket: storageConfig.bucket,
        Key: storageKey,
      }),
    );
    return true;
  } catch (error) {
    const status = (error as { $metadata?: { httpStatusCode?: number } })
      ?.$metadata?.httpStatusCode;
    if (status === 404) {
      return false;
    }
    throw error;
  }
}

export async function deleteS3Object(storageKey: string): Promise<void> {
  try {
    await s3Client.send(
      new DeleteObjectCommand({
        Bucket: storageConfig.bucket,
        Key: storageKey,
      }),
    );
  } catch {
    // Ignore deletion errors during cleanup
  }
}

export async function listS3Objects(prefix?: string): Promise<string[]> {
  const result = await s3Client.send(
    new ListObjectsV2Command({
      Bucket: storageConfig.bucket,
      Prefix: prefix,
    }),
  );

  return (result.Contents ?? []).map((item) => item.Key!).filter(Boolean);
}

export function parsePresignedUrl(urlStr: string): {
  url: URL;
  expiresIn: number | null;
  hasSignature: boolean;
  hasAlgorithm: boolean;
} {
  const parsed = new URL(urlStr);
  const expiresParam = parsed.searchParams.get('X-Amz-Expires');
  return {
    url: parsed,
    expiresIn: expiresParam ? parseInt(expiresParam, 10) : null,
    hasSignature: parsed.searchParams.has('X-Amz-Signature'),
    hasAlgorithm: parsed.searchParams.has('X-Amz-Algorithm'),
  };
}
