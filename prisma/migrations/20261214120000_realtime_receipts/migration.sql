-- Message ticks: how far each person has received a conversation, and where they joined it.

-- DropIndex (the new unique index starts with "authorId", so it serves the same lookups)
DROP INDEX "WorkspaceMessage_authorId_idx";

-- AlterTable
ALTER TABLE "WorkspaceMessage" ADD COLUMN     "clientId" TEXT;

-- AlterTable
ALTER TABLE "WorkspaceRead" ADD COLUMN     "deliveredSeq" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "sinceSeq" INTEGER NOT NULL DEFAULT 0;

-- CreateIndex
CREATE UNIQUE INDEX "WorkspaceMessage_authorId_clientId_key" ON "WorkspaceMessage"("authorId", "clientId");

-- Whoever has read a message has also received it.
UPDATE "WorkspaceRead" SET "deliveredSeq" = "lastSeq";
