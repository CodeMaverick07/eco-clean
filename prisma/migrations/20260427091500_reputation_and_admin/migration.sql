-- Reputation fields
ALTER TABLE "User" ADD COLUMN "reliabilityScore" DOUBLE PRECISION NOT NULL DEFAULT 0;

ALTER TABLE "OrganizerProfile"
  ADD COLUMN "trustScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
  ADD COLUMN "verificationRequested" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "verificationRequestedAt" TIMESTAMP(3);

-- Abuse report system
CREATE TYPE "AbuseTargetType" AS ENUM ('USER', 'EVENT');
CREATE TYPE "AbuseReportStatus" AS ENUM ('OPEN', 'RESOLVED', 'REJECTED');

CREATE TABLE "AbuseReport" (
  "id" TEXT NOT NULL,
  "targetType" "AbuseTargetType" NOT NULL,
  "targetId" TEXT NOT NULL,
  "reason" TEXT NOT NULL,
  "status" "AbuseReportStatus" NOT NULL DEFAULT 'OPEN',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "resolvedAt" TIMESTAMP(3),
  "reporterId" TEXT NOT NULL,
  "resolvedById" TEXT,
  CONSTRAINT "AbuseReport_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "AbuseReport_targetType_targetId_idx" ON "AbuseReport"("targetType","targetId");
CREATE INDEX "AbuseReport_status_createdAt_idx" ON "AbuseReport"("status","createdAt");

ALTER TABLE "AbuseReport" ADD CONSTRAINT "AbuseReport_reporterId_fkey"
  FOREIGN KEY ("reporterId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "AbuseReport" ADD CONSTRAINT "AbuseReport_resolvedById_fkey"
  FOREIGN KEY ("resolvedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

