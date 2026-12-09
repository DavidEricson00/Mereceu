-- AlterTable: preserve child points on family leave/rejoin
ALTER TABLE "family_child" ADD COLUMN "leftAt" TIMESTAMP(3);

-- AlterTable: add snapshot columns and familyId to task_completion (nullable first for backfill)
ALTER TABLE "task_completion"
  ADD COLUMN "familyId" UUID,
  ADD COLUMN "taskTitle" TEXT,
  ADD COLUMN "taskPoints" INTEGER,
  ADD COLUMN "taskCategory" "TaskCategory";

-- Backfill existing task_completion rows from their parent task
UPDATE "task_completion" tc
SET
  "familyId" = t."familyId",
  "taskTitle" = t."title",
  "taskPoints" = t."points",
  "taskCategory" = t."category"
FROM "task" t
WHERE tc."taskId" = t."id";

-- Enforce NOT NULL on backfilled snapshot columns and allow taskId to become NULL on task delete
ALTER TABLE "task_completion"
  ALTER COLUMN "familyId" SET NOT NULL,
  ALTER COLUMN "taskTitle" SET NOT NULL,
  ALTER COLUMN "taskPoints" SET NOT NULL,
  ALTER COLUMN "taskCategory" SET NOT NULL,
  ALTER COLUMN "taskId" DROP NOT NULL;

-- DropForeignKey
ALTER TABLE "task_completion" DROP CONSTRAINT "task_completion_taskId_fkey";

-- DropForeignKey
ALTER TABLE "task_completion" DROP CONSTRAINT "task_completion_reviewedById_fkey";

-- CreateIndex
CREATE INDEX "task_completion_familyId_childId_idx" ON "task_completion"("familyId", "childId");

-- AddForeignKey
ALTER TABLE "task_completion" ADD CONSTRAINT "task_completion_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "family"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_completion" ADD CONSTRAINT "task_completion_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "task"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_completion" ADD CONSTRAINT "task_completion_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "responsible"("id") ON DELETE SET NULL ON UPDATE CASCADE;
