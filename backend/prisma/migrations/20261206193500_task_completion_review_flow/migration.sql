-- CreateEnum
CREATE TYPE "TaskCompletionStatus" AS ENUM ('EM_ANALISE', 'APROVADA', 'RECUSADA');

-- Migrate task_completion.status to TaskCompletionStatus preserving data
ALTER TABLE "task_completion" ALTER COLUMN "status" DROP DEFAULT;

ALTER TABLE "task_completion"
ALTER COLUMN "status" TYPE "TaskCompletionStatus"
USING (
  CASE "status"::text
    WHEN 'PENDENTE' THEN 'EM_ANALISE'
    WHEN 'EM_ANDAMENTO' THEN 'EM_ANALISE'
    WHEN 'EM_ANALISE' THEN 'EM_ANALISE'
    WHEN 'APROVADA' THEN 'APROVADA'
    WHEN 'RECUSADA' THEN 'RECUSADA'
    ELSE 'EM_ANALISE'
  END
)::"TaskCompletionStatus";

ALTER TABLE "task_completion" ALTER COLUMN "status" SET DEFAULT 'EM_ANALISE';

-- Recreate TaskStatus enum and migrate task.status preserving data
CREATE TYPE "TaskStatus_new" AS ENUM ('ABERTA', 'EM_ANALISE', 'FECHADA');

ALTER TABLE "task" ALTER COLUMN "status" DROP DEFAULT;

ALTER TABLE "task"
ALTER COLUMN "status" TYPE "TaskStatus_new"
USING (
  CASE "status"::text
    WHEN 'PENDENTE' THEN 'ABERTA'
    WHEN 'EM_ANDAMENTO' THEN 'ABERTA'
    WHEN 'EM_ANALISE' THEN 'EM_ANALISE'
    WHEN 'APROVADA' THEN 'FECHADA'
    WHEN 'RECUSADA' THEN 'ABERTA'
    ELSE 'ABERTA'
  END
)::"TaskStatus_new";

ALTER TYPE "TaskStatus" RENAME TO "TaskStatus_old";
ALTER TYPE "TaskStatus_new" RENAME TO "TaskStatus";
DROP TYPE "TaskStatus_old";

ALTER TABLE "task" ALTER COLUMN "status" SET DEFAULT 'ABERTA';

-- Reconcile consistency between task.status and task_completion.status
UPDATE "task" t
SET "status" = 'EM_ANALISE'
WHERE EXISTS (
  SELECT 1
  FROM "task_completion" tc
  WHERE tc."taskId" = t."id"
    AND tc."status" = 'EM_ANALISE'
);

UPDATE "task" t
SET "status" = 'FECHADA'
WHERE EXISTS (
  SELECT 1
  FROM "task_completion" tc
  WHERE tc."taskId" = t."id"
    AND tc."status" = 'APROVADA'
);

-- DropForeignKey
ALTER TABLE "task_completion" DROP CONSTRAINT "task_completion_approvedById_fkey";

-- Rename columns in task_completion preserving data
ALTER TABLE "task_completion" RENAME COLUMN "approvedById" TO "reviewedById";
ALTER TABLE "task_completion" RENAME COLUMN "approvedAt" TO "reviewedAt";

-- Add rejectionReason and make completedAt NOT NULL with default
ALTER TABLE "task_completion" ADD COLUMN "rejectionReason" TEXT;

UPDATE "task_completion"
SET "completedAt" = CURRENT_TIMESTAMP
WHERE "completedAt" IS NULL;

ALTER TABLE "task_completion"
ALTER COLUMN "completedAt" SET NOT NULL,
ALTER COLUMN "completedAt" SET DEFAULT CURRENT_TIMESTAMP;

-- CreateIndex
CREATE INDEX "task_completion_taskId_idx" ON "task_completion"("taskId");

-- CreateIndex
CREATE INDEX "task_completion_childId_idx" ON "task_completion"("childId");

-- CreateIndex
CREATE INDEX "task_completion_status_idx" ON "task_completion"("status");

-- AddForeignKey
ALTER TABLE "task_completion" ADD CONSTRAINT "task_completion_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "responsible"("id") ON DELETE SET NULL ON UPDATE CASCADE;
