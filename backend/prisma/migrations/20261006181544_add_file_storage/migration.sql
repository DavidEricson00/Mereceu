-- AlterTable
ALTER TABLE "child"
ADD COLUMN "photoFileId" UUID;

-- AlterTable
ALTER TABLE "responsible"
ADD COLUMN "photoFileId" UUID;

-- AlterTable
ALTER TABLE "reward"
ADD COLUMN "imageFileId" UUID,
ADD COLUMN "libraryImageId" UUID;

-- AlterTable
ALTER TABLE "task"
ADD COLUMN "imageFileId" UUID,
ADD COLUMN "libraryImageId" UUID;

-- AlterTable
ALTER TABLE "task_completion"
ADD COLUMN "proofFileId" UUID;


-- CreateTable
CREATE TABLE "file" (
    "id" UUID NOT NULL,
    "storageKey" TEXT NOT NULL,
    "originalName" TEXT,
    "mimeType" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "file_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "library_image" (
    "id" UUID NOT NULL,
    "fileId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "library_image_pkey" PRIMARY KEY ("id")
);


-- =========================================================
-- MIGRAÇÃO DOS DADOS EXISTENTES
-- =========================================================

-- Responsible.photoUrl -> File
INSERT INTO "file" (
    "id",
    "storageKey",
    "originalName",
    "mimeType",
    "size"
)
SELECT
    gen_random_uuid(),
    'legacy/responsible/' || r."id"::text,
    r."photoUrl",
    'application/octet-stream',
    0
FROM "responsible" r
WHERE r."photoUrl" IS NOT NULL;

UPDATE "responsible" r
SET "photoFileId" = f."id"
FROM "file" f
WHERE f."storageKey" = 'legacy/responsible/' || r."id"::text;


-- Child.photoUrl -> File
INSERT INTO "file" (
    "id",
    "storageKey",
    "originalName",
    "mimeType",
    "size"
)
SELECT
    gen_random_uuid(),
    'legacy/child/' || c."id"::text,
    c."photoUrl",
    'application/octet-stream',
    0
FROM "child" c
WHERE c."photoUrl" IS NOT NULL;

UPDATE "child" c
SET "photoFileId" = f."id"
FROM "file" f
WHERE f."storageKey" = 'legacy/child/' || c."id"::text;


-- Reward.imageUrl -> File
INSERT INTO "file" (
    "id",
    "storageKey",
    "originalName",
    "mimeType",
    "size"
)
SELECT
    gen_random_uuid(),
    'legacy/reward/' || r."id"::text,
    r."imageUrl",
    'application/octet-stream',
    0
FROM "reward" r
WHERE r."imageUrl" IS NOT NULL;

UPDATE "reward" r
SET "imageFileId" = f."id"
FROM "file" f
WHERE f."storageKey" = 'legacy/reward/' || r."id"::text;


-- TaskCompletion.proofPhoto -> File
INSERT INTO "file" (
    "id",
    "storageKey",
    "originalName",
    "mimeType",
    "size"
)
SELECT
    gen_random_uuid(),
    'legacy/task-completion/' || tc."id"::text,
    tc."proofPhoto",
    'application/octet-stream',
    0
FROM "task_completion" tc
WHERE tc."proofPhoto" IS NOT NULL;

UPDATE "task_completion" tc
SET "proofFileId" = f."id"
FROM "file" f
WHERE f."storageKey" = 'legacy/task-completion/' || tc."id"::text;


-- =========================================================
-- ÍNDICES
-- =========================================================

CREATE UNIQUE INDEX "file_storageKey_key"
ON "file"("storageKey");

CREATE UNIQUE INDEX "library_image_fileId_key"
ON "library_image"("fileId");

CREATE UNIQUE INDEX "child_photoFileId_key"
ON "child"("photoFileId");

CREATE UNIQUE INDEX "responsible_photoFileId_key"
ON "responsible"("photoFileId");

CREATE UNIQUE INDEX "reward_imageFileId_key"
ON "reward"("imageFileId");

CREATE UNIQUE INDEX "task_imageFileId_key"
ON "task"("imageFileId");

CREATE UNIQUE INDEX "task_completion_proofFileId_key"
ON "task_completion"("proofFileId");


-- =========================================================
-- FOREIGN KEYS
-- =========================================================

ALTER TABLE "library_image"
ADD CONSTRAINT "library_image_fileId_fkey"
FOREIGN KEY ("fileId")
REFERENCES "file"("id")
ON DELETE CASCADE
ON UPDATE CASCADE;

ALTER TABLE "responsible"
ADD CONSTRAINT "responsible_photoFileId_fkey"
FOREIGN KEY ("photoFileId")
REFERENCES "file"("id")
ON DELETE SET NULL
ON UPDATE CASCADE;

ALTER TABLE "child"
ADD CONSTRAINT "child_photoFileId_fkey"
FOREIGN KEY ("photoFileId")
REFERENCES "file"("id")
ON DELETE SET NULL
ON UPDATE CASCADE;

ALTER TABLE "task"
ADD CONSTRAINT "task_imageFileId_fkey"
FOREIGN KEY ("imageFileId")
REFERENCES "file"("id")
ON DELETE SET NULL
ON UPDATE CASCADE;

ALTER TABLE "task"
ADD CONSTRAINT "task_libraryImageId_fkey"
FOREIGN KEY ("libraryImageId")
REFERENCES "library_image"("id")
ON DELETE SET NULL
ON UPDATE CASCADE;

ALTER TABLE "task_completion"
ADD CONSTRAINT "task_completion_proofFileId_fkey"
FOREIGN KEY ("proofFileId")
REFERENCES "file"("id")
ON DELETE SET NULL
ON UPDATE CASCADE;

ALTER TABLE "reward"
ADD CONSTRAINT "reward_imageFileId_fkey"
FOREIGN KEY ("imageFileId")
REFERENCES "file"("id")
ON DELETE SET NULL
ON UPDATE CASCADE;

ALTER TABLE "reward"
ADD CONSTRAINT "reward_libraryImageId_fkey"
FOREIGN KEY ("libraryImageId")
REFERENCES "library_image"("id")
ON DELETE SET NULL
ON UPDATE CASCADE;


-- =========================================================
-- REMOÇÃO DOS CAMPOS LEGADOS
-- =========================================================

ALTER TABLE "child"
DROP COLUMN "photoUrl";

ALTER TABLE "responsible"
DROP COLUMN "photoUrl";

ALTER TABLE "reward"
DROP COLUMN "imageUrl";

ALTER TABLE "task_completion"
DROP COLUMN "proofPhoto";
