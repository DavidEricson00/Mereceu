/*
  Warnings:

  - You are about to drop the column `libraryImageId` on the `reward` table. All the data in the column will be lost.
  - You are about to drop the column `libraryImageId` on the `task` table. All the data in the column will be lost.
  - You are about to drop the `library_image` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "library_image" DROP CONSTRAINT "library_image_fileId_fkey";

-- DropForeignKey
ALTER TABLE "reward" DROP CONSTRAINT "reward_libraryImageId_fkey";

-- DropForeignKey
ALTER TABLE "task" DROP CONSTRAINT "task_libraryImageId_fkey";

-- AlterTable
ALTER TABLE "reward" DROP COLUMN "libraryImageId";

-- AlterTable
ALTER TABLE "task" DROP COLUMN "libraryImageId";

-- DropTable
DROP TABLE "library_image";
