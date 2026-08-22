/*
  Warnings:

  - You are about to drop the column `points` on the `child` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[loginCode]` on the table `child` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "child" DROP COLUMN "points";

-- AlterTable
ALTER TABLE "family_child" ADD COLUMN     "points" INTEGER NOT NULL DEFAULT 0;

-- CreateIndex
CREATE UNIQUE INDEX "child_loginCode_key" ON "child"("loginCode");
