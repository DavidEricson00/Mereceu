/*
  Warnings:

  - You are about to drop the column `createdById` on the `reward` table. All the data in the column will be lost.
  - You are about to drop the column `createdById` on the `task` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "reward" DROP CONSTRAINT "reward_createdById_fkey";

-- DropForeignKey
ALTER TABLE "task" DROP CONSTRAINT "task_createdById_fkey";

-- AlterTable
ALTER TABLE "reward" DROP COLUMN "createdById";

-- AlterTable
ALTER TABLE "task" DROP COLUMN "createdById";
