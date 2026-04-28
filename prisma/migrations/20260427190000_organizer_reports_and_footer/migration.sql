-- Organizer profile preferences + report unread tracking
ALTER TABLE "OrganizerProfile"
  ADD COLUMN "lastReportsVisitedAt" TIMESTAMP(3),
  ADD COLUMN "defaultRadiusKm" INTEGER NOT NULL DEFAULT 25,
  ADD COLUMN "monthlyWasteGoalKg" DOUBLE PRECISION NOT NULL DEFAULT 100;

-- Poster template enum
CREATE TYPE "PosterTemplate" AS ENUM ('MINIMAL','BOLD','INFOGRAPHIC');

-- AI statistical reports (organizer)
CREATE TABLE "AiStatReport" (
  "id" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "organizerId" TEXT NOT NULL,
  "eventId" TEXT NOT NULL,
  "imageUrl" TEXT NOT NULL,
  "wasteTypes" TEXT[],
  "confidence" JSONB,
  "estimatedWeightKg" DOUBLE PRECISION,
  "impactScore" DOUBLE PRECISION,
  "summary" TEXT,
  "needsReview" BOOLEAN NOT NULL DEFAULT false,
  "posterTemplate" "PosterTemplate",
  "posterImageUrl" TEXT,
  CONSTRAINT "AiStatReport_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "AiStatReport_organizerId_createdAt_idx" ON "AiStatReport"("organizerId","createdAt");
CREATE INDEX "AiStatReport_eventId_createdAt_idx" ON "AiStatReport"("eventId","createdAt");

ALTER TABLE "AiStatReport" ADD CONSTRAINT "AiStatReport_organizerId_fkey"
  FOREIGN KEY ("organizerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "AiStatReport" ADD CONSTRAINT "AiStatReport_eventId_fkey"
  FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Partner inquiries (Partner With Us form)
CREATE TABLE "PartnerInquiry" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "organization" TEXT,
  "email" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PartnerInquiry_pkey" PRIMARY KEY ("id")
);

