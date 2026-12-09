-- Resgate de recompensas: snapshot no histórico + sobrevivência à exclusão da recompensa.

-- 1. Colunas novas, ainda nullable (a tabela pode ter linhas)
ALTER TABLE "reward_redemption"
  ADD COLUMN "familyId"   UUID,
  ADD COLUMN "rewardName" TEXT,
  ADD COLUMN "costPoints" INTEGER;

-- 2. Backfill a partir da recompensa
UPDATE "reward_redemption" rr
SET "familyId"   = r."familyId",
    "rewardName" = r."name",
    "costPoints" = r."costPoints"
FROM "reward" r
WHERE r."id" = rr."rewardId";

-- 3. NOT NULL
ALTER TABLE "reward_redemption"
  ALTER COLUMN "familyId"   SET NOT NULL,
  ALTER COLUMN "rewardName" SET NOT NULL,
  ALTER COLUMN "costPoints" SET NOT NULL;

-- 4. rewardId nullable e FK de CASCADE para SET NULL
ALTER TABLE "reward_redemption" ALTER COLUMN "rewardId" DROP NOT NULL;

ALTER TABLE "reward_redemption" DROP CONSTRAINT "reward_redemption_rewardId_fkey";
ALTER TABLE "reward_redemption"
  ADD CONSTRAINT "reward_redemption_rewardId_fkey"
  FOREIGN KEY ("rewardId") REFERENCES "reward"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- 5. FK da família e índices
ALTER TABLE "reward_redemption"
  ADD CONSTRAINT "reward_redemption_familyId_fkey"
  FOREIGN KEY ("familyId") REFERENCES "family"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE INDEX "reward_redemption_familyId_childId_idx" ON "reward_redemption"("familyId", "childId");
CREATE INDEX "reward_redemption_status_idx" ON "reward_redemption"("status");