-- CreateEnum
CREATE TYPE "ContractType" AS ENUM ('FULL_TIME', 'PART_TIME', 'CONTRACT');

-- CreateEnum
CREATE TYPE "MessageSide" AS ENUM ('CLIENT', 'TEAM', 'GARVHEM');

-- AlterEnum
ALTER TYPE "Role" ADD VALUE 'CLIENT';

-- CreateTable
CREATE TABLE "Workspace" (
    "id" TEXT NOT NULL,
    "clientName" TEXT NOT NULL,
    "projectName" TEXT NOT NULL,
    "contractType" "ContractType" NOT NULL DEFAULT 'FULL_TIME',
    "endedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Workspace_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkspaceMember" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WorkspaceMember_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Seat" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "title" TEXT,
    "contractType" "ContractType" NOT NULL DEFAULT 'FULL_TIME',
    "userId" TEXT,
    "endedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Seat_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkspaceTask" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "seatId" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "status" "TaskStatus" NOT NULL DEFAULT 'TODO',
    "priority" "TaskPriority" NOT NULL DEFAULT 'MEDIUM',
    "dueDate" DATE,
    "createdById" TEXT,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WorkspaceTask_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkspaceReport" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "seatId" TEXT NOT NULL,
    "authorId" TEXT,
    "workDate" DATE NOT NULL,
    "summary" TEXT NOT NULL,
    "hours" DECIMAL(4,2),
    "taskIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "blockers" TEXT NOT NULL DEFAULT '',
    "nextPlan" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WorkspaceReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkspaceMessage" (
    "seq" SERIAL NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "side" "MessageSide" NOT NULL,
    "authorId" TEXT,
    "seatId" TEXT,
    "authorName" TEXT,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WorkspaceMessage_pkey" PRIMARY KEY ("seq")
);

-- CreateTable
CREATE TABLE "WorkspaceRead" (
    "workspaceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "lastSeq" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "WorkspaceRead_pkey" PRIMARY KEY ("workspaceId","userId")
);

-- CreateIndex
CREATE INDEX "Workspace_endedAt_createdAt_idx" ON "Workspace"("endedAt", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "WorkspaceMember_userId_key" ON "WorkspaceMember"("userId");

-- CreateIndex
CREATE INDEX "WorkspaceMember_workspaceId_idx" ON "WorkspaceMember"("workspaceId");

-- CreateIndex
CREATE UNIQUE INDEX "Seat_userId_key" ON "Seat"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Seat_workspaceId_code_key" ON "Seat"("workspaceId", "code");

-- CreateIndex
CREATE INDEX "WorkspaceTask_workspaceId_status_updatedAt_idx" ON "WorkspaceTask"("workspaceId", "status", "updatedAt");

-- CreateIndex
CREATE INDEX "WorkspaceTask_seatId_status_idx" ON "WorkspaceTask"("seatId", "status");

-- CreateIndex
CREATE INDEX "WorkspaceTask_createdById_idx" ON "WorkspaceTask"("createdById");

-- CreateIndex
CREATE INDEX "WorkspaceReport_workspaceId_workDate_idx" ON "WorkspaceReport"("workspaceId", "workDate");

-- CreateIndex
CREATE INDEX "WorkspaceReport_workDate_idx" ON "WorkspaceReport"("workDate");

-- CreateIndex
CREATE INDEX "WorkspaceReport_authorId_idx" ON "WorkspaceReport"("authorId");

-- CreateIndex
CREATE UNIQUE INDEX "WorkspaceReport_seatId_workDate_key" ON "WorkspaceReport"("seatId", "workDate");

-- CreateIndex
CREATE INDEX "WorkspaceMessage_workspaceId_seq_idx" ON "WorkspaceMessage"("workspaceId", "seq");

-- CreateIndex
CREATE INDEX "WorkspaceMessage_authorId_idx" ON "WorkspaceMessage"("authorId");

-- CreateIndex
CREATE INDEX "WorkspaceMessage_seatId_idx" ON "WorkspaceMessage"("seatId");

-- CreateIndex
CREATE INDEX "WorkspaceRead_userId_idx" ON "WorkspaceRead"("userId");

-- AddForeignKey
ALTER TABLE "WorkspaceMember" ADD CONSTRAINT "WorkspaceMember_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkspaceMember" ADD CONSTRAINT "WorkspaceMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Seat" ADD CONSTRAINT "Seat_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Seat" ADD CONSTRAINT "Seat_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkspaceTask" ADD CONSTRAINT "WorkspaceTask_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkspaceTask" ADD CONSTRAINT "WorkspaceTask_seatId_fkey" FOREIGN KEY ("seatId") REFERENCES "Seat"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkspaceTask" ADD CONSTRAINT "WorkspaceTask_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkspaceReport" ADD CONSTRAINT "WorkspaceReport_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkspaceReport" ADD CONSTRAINT "WorkspaceReport_seatId_fkey" FOREIGN KEY ("seatId") REFERENCES "Seat"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkspaceReport" ADD CONSTRAINT "WorkspaceReport_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkspaceMessage" ADD CONSTRAINT "WorkspaceMessage_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkspaceMessage" ADD CONSTRAINT "WorkspaceMessage_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkspaceMessage" ADD CONSTRAINT "WorkspaceMessage_seatId_fkey" FOREIGN KEY ("seatId") REFERENCES "Seat"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkspaceRead" ADD CONSTRAINT "WorkspaceRead_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkspaceRead" ADD CONSTRAINT "WorkspaceRead_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Same rule as every other table: Supabase's REST API must expose nothing.
ALTER TABLE "Workspace" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "WorkspaceMember" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Seat" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "WorkspaceTask" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "WorkspaceReport" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "WorkspaceMessage" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "WorkspaceRead" ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
      EXECUTE format('REVOKE ALL ON "Workspace", "WorkspaceMember", "Seat", "WorkspaceTask", "WorkspaceReport", "WorkspaceMessage", "WorkspaceRead" FROM %I', r);
      EXECUTE format('REVOKE ALL ON SEQUENCE "WorkspaceMessage_seq_seq" FROM %I', r);
    END IF;
  END LOOP;
END $$;
