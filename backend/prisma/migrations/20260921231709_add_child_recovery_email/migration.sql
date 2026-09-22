ALTER TABLE "child"
ADD COLUMN "recoveryEmail" TEXT;

UPDATE "child"
SET "recoveryEmail" = 'responsavel@example.com'
WHERE "recoveryEmail" IS NULL;

ALTER TABLE "child"
ALTER COLUMN "recoveryEmail" SET NOT NULL;
