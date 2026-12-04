-- CreateEnum
CREATE TYPE "CondonationStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateTable
CREATE TABLE "AdmitCardCondonation" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "term" TEXT NOT NULL,
    "attendancePct" DOUBLE PRECISION NOT NULL,
    "status" "CondonationStatus" NOT NULL DEFAULT 'PENDING',
    "reason" TEXT NOT NULL,
    "reviewedBy" TEXT,
    "reviewRemarks" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdmitCardCondonation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AdmitCardCondonation_studentId_idx" ON "AdmitCardCondonation"("studentId");

-- CreateIndex
CREATE INDEX "AdmitCardCondonation_status_idx" ON "AdmitCardCondonation"("status");

-- CreateIndex
CREATE UNIQUE INDEX "AdmitCardCondonation_studentId_term_key" ON "AdmitCardCondonation"("studentId", "term");

-- AddForeignKey
ALTER TABLE "AdmitCardCondonation" ADD CONSTRAINT "AdmitCardCondonation_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("studentId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdmitCardCondonation" ADD CONSTRAINT "AdmitCardCondonation_reviewedBy_fkey" FOREIGN KEY ("reviewedBy") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
