-- CreateEnum
CREATE TYPE "ParentCallOutcome" AS ENUM ('CONNECTED_INFORMED', 'CALL_UNANSWERED', 'NUMBER_INVALID', 'MEETING_AGREED', 'PARENT_DISPUTED');

-- CreateTable
CREATE TABLE "ParentEscalationToken" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "lastViewedAt" TIMESTAMP(3),
    "viewCount" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ParentEscalationToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ParentCallLog" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "mentorId" TEXT NOT NULL,
    "callDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "callOutcome" "ParentCallOutcome" NOT NULL,
    "guardianName" TEXT,
    "guardianPhone" TEXT,
    "remarks" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ParentCallLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ParentEscalationToken_token_key" ON "ParentEscalationToken"("token");

-- CreateIndex
CREATE INDEX "ParentEscalationToken_studentId_idx" ON "ParentEscalationToken"("studentId");

-- CreateIndex
CREATE INDEX "ParentEscalationToken_expiresAt_idx" ON "ParentEscalationToken"("expiresAt");

-- CreateIndex
CREATE INDEX "ParentCallLog_studentId_callDate_idx" ON "ParentCallLog"("studentId", "callDate");

-- CreateIndex
CREATE INDEX "ParentCallLog_mentorId_callDate_idx" ON "ParentCallLog"("mentorId", "callDate");

-- AddForeignKey
ALTER TABLE "ParentEscalationToken" ADD CONSTRAINT "ParentEscalationToken_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("studentId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ParentCallLog" ADD CONSTRAINT "ParentCallLog_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("studentId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ParentCallLog" ADD CONSTRAINT "ParentCallLog_mentorId_fkey" FOREIGN KEY ("mentorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
