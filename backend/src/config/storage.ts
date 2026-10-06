import { Client } from 'minio';

import { env } from './env.js';

export const storageConfig = {
  endpoint: env.MINIO_ENDPOINT,
  port: env.MINIO_PORT,
  useSSL: env.MINIO_USE_SSL,
  accessKey: env.MINIO_ACCESS_KEY,
  secretKey: env.MINIO_SECRET_KEY,
  bucket: env.MINIO_BUCKET,
};

export const minioClient = new Client({
  endPoint: storageConfig.endpoint,
  port: storageConfig.port,
  useSSL: storageConfig.useSSL,
  accessKey: storageConfig.accessKey,
  secretKey: storageConfig.secretKey,
});
