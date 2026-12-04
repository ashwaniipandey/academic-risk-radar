-- CreateEnum
CREATE TYPE "ExemptionType" AS ENUM ('MEDICAL', 'SPORTS_OD', 'HACKATHON_OD', 'COLLEGE_EVENT', 'OTHER');

-- CreateEnum
CREATE TYPE "ExemptionStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateTable
CREATE TABLE "AttendanceExemption" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "type" "ExemptionType" NOT NULL,
    "subjectCode" TEXT NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "missedLecturesCount" INTEGER NOT NULL DEFAULT 1,
    "reason" TEXT NOT NULL,
    "documentUrl" TEXT,
    "status" "ExemptionStatus" NOT NULL DEFAULT 'PENDING',
    "reviewedBy" TEXT,
    "reviewRemarks" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AttendanceExemption_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AttendanceExemption_studentId_idx" ON "AttendanceExemption"("studentId");

-- CreateIndex
CREATE INDEX "AttendanceExemption_status_idx" ON "AttendanceExemption"("status");

-- CreateIndex
CREATE INDEX "AttendanceExemption_subjectCode_idx" ON "AttendanceExemption"("subjectCode");

-- CreateIndex
CREATE INDEX "AttendanceExemption_reviewedBy_idx" ON "AttendanceExemption"("reviewedBy");

-- AddForeignKey
ALTER TABLE "AttendanceExemption" ADD CONSTRAINT "AttendanceExemption_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("studentId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AttendanceExemption" ADD CONSTRAINT "AttendanceExemption_reviewedBy_fkey" FOREIGN KEY ("reviewedBy") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
