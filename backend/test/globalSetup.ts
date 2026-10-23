import { execSync } from 'node:child_process';

import {
  CreateBucketCommand,
  DeleteObjectsCommand,
  HeadBucketCommand,
  ListObjectsV2Command,
  S3Client,
} from '@aws-sdk/client-s3';

const TEST_S3 = {
  endpoint: 'http://localhost:4566',
  region: 'us-east-1',
  accessKey: 'test',
  secretKey: 'test',
  bucket: 'mereceu-test',
};

async function resetTestBucket(): Promise<void> {
  const s3 = new S3Client({
    region: TEST_S3.region,
    endpoint: TEST_S3.endpoint,
    forcePathStyle: true,
    credentials: {
      accessKeyId: TEST_S3.accessKey,
      secretAccessKey: TEST_S3.secretKey,
    },
  });

  try {
    await s3.send(new HeadBucketCommand({ Bucket: TEST_S3.bucket }));
  } catch (error) {
    const status = (error as { $metadata?: { httpStatusCode?: number } })
      .$metadata?.httpStatusCode;

    if (status !== 404) {
      throw new Error(
        `LocalStack inacessível em ${TEST_S3.endpoint}. ` +
          `Rode: docker compose up -d localstack. (${(error as Error).message})`,
      );
    }

    await s3.send(new CreateBucketCommand({ Bucket: TEST_S3.bucket }));
    return;
  }

  for (;;) {
    const page = await s3.send(
      new ListObjectsV2Command({ Bucket: TEST_S3.bucket }),
    );

    const objects = (page.Contents ?? []).flatMap((object) =>
      object.Key ? [{ Key: object.Key }] : [],
    );

    if (objects.length === 0) {
      break;
    }

    await s3.send(
      new DeleteObjectsCommand({
        Bucket: TEST_S3.bucket,
        Delete: { Objects: objects, Quiet: true },
      }),
    );
  }
}

export default async () => {
  process.env.DATABASE_URL =
    'postgresql://postgres:postgres@localhost:5433/mereceu_test';

  process.env.S3_ENDPOINT = TEST_S3.endpoint;
  process.env.S3_PUBLIC_ENDPOINT = TEST_S3.endpoint;
  process.env.S3_REGION = TEST_S3.region;
  process.env.S3_ACCESS_KEY = TEST_S3.accessKey;
  process.env.S3_SECRET_KEY = TEST_S3.secretKey;
  process.env.S3_BUCKET = TEST_S3.bucket;
  process.env.S3_FORCE_PATH_STYLE = 'true';

  execSync('npx prisma migrate reset --force', {
    stdio: 'inherit',
    env: process.env,
  });

  await resetTestBucket();
};
