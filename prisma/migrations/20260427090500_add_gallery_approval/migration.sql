-- Add approval flag to EventGallery (moderation)
ALTER TABLE "EventGallery" ADD COLUMN "isApproved" BOOLEAN NOT NULL DEFAULT false;

