-- Advanced fraud detection fields on WasteReport
ALTER TABLE "WasteReport"
  ADD COLUMN "imagePHash" TEXT,
  ADD COLUMN "isSuspicious" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "suspiciousReasons" TEXT[] DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN "metadataCapturedAt" TIMESTAMP(3),
  ADD COLUMN "metadataLat" DOUBLE PRECISION,
  ADD COLUMN "metadataLng" DOUBLE PRECISION;

