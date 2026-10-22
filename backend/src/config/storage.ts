import {
  CreateBucketCommand,
  HeadBucketCommand,
  S3Client,
} from '@aws-sdk/client-s3';

import { env } from './env.js';

export const storageConfig = {
  bucket: env.S3_BUCKET,
};

export const s3Client = new S3Client({
  region: env.S3_REGION,
  // Só inclui o endpoint se estiver definido (vazio = AWS real)
  ...(env.S3_ENDPOINT ? { endpoint: env.S3_ENDPOINT } : {}),
  forcePathStyle: env.S3_FORCE_PATH_STYLE,
  credentials: {
    accessKeyId: env.S3_ACCESS_KEY,
    secretAccessKey: env.S3_SECRET_KEY,
  },
});

export async function ensureBucket(): Promise<void> {
  try {
    await s3Client.send(
      new HeadBucketCommand({ Bucket: storageConfig.bucket }),
    );
  } catch (error) {
    const status = (error as { $metadata?: { httpStatusCode?: number } })
      .$metadata?.httpStatusCode;

    if (status !== 404) {
      throw error;
    }

    await s3Client.send(
      new CreateBucketCommand({ Bucket: storageConfig.bucket }),
    );
  }
}
