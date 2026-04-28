-- Enums
CREATE TYPE "BadgeAudience" AS ENUM ('VOLUNTEER', 'ORGANIZER');
CREATE TYPE "RewardRedemptionStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- User/OrganizerProfile additions
ALTER TABLE "User" ADD COLUMN "referralCount" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "OrganizerProfile" ADD COLUMN "organizerBadges" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- Impact tiers
CREATE TABLE "ImpactTier" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "minPoints" INTEGER NOT NULL,
  "icon" TEXT,
  "color" TEXT,
  "rankOrder" INTEGER NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ImpactTier_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ImpactTier_name_key" ON "ImpactTier"("name");
CREATE UNIQUE INDEX "ImpactTier_rankOrder_key" ON "ImpactTier"("rankOrder");

-- Badge catalog
CREATE TABLE "BadgeCatalog" (
  "id" TEXT NOT NULL,
  "key" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "audience" "BadgeAudience" NOT NULL,
  "metric" TEXT NOT NULL,
  "threshold" DOUBLE PRECISION NOT NULL,
  "icon" TEXT,
  "color" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "BadgeCatalog_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "BadgeCatalog_key_key" ON "BadgeCatalog"("key");

-- User badges with progress
CREATE TABLE "UserBadge" (
  "id" TEXT NOT NULL,
  "earnedAt" TIMESTAMP(3),
  "progress" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "isEarned" BOOLEAN NOT NULL DEFAULT false,
  "userId" TEXT NOT NULL,
  "badgeKey" TEXT NOT NULL,
  CONSTRAINT "UserBadge_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "UserBadge_userId_badgeKey_key" ON "UserBadge"("userId","badgeKey");
CREATE INDEX "UserBadge_userId_isEarned_idx" ON "UserBadge"("userId","isEarned");
ALTER TABLE "UserBadge" ADD CONSTRAINT "UserBadge_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserBadge" ADD CONSTRAINT "UserBadge_badgeKey_fkey"
  FOREIGN KEY ("badgeKey") REFERENCES "BadgeCatalog"("key") ON DELETE CASCADE ON UPDATE CASCADE;

-- Reward catalog + redemption
CREATE TABLE "RewardCatalog" (
  "id" TEXT NOT NULL,
  "key" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "requiredPoints" INTEGER NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "RewardCatalog_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "RewardCatalog_key_key" ON "RewardCatalog"("key");

CREATE TABLE "RewardRedemption" (
  "id" TEXT NOT NULL,
  "rewardKey" TEXT NOT NULL,
  "status" "RewardRedemptionStatus" NOT NULL DEFAULT 'PENDING',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "organizerId" TEXT NOT NULL,
  CONSTRAINT "RewardRedemption_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "RewardRedemption_organizerId_rewardKey_key" ON "RewardRedemption"("organizerId","rewardKey");
CREATE INDEX "RewardRedemption_status_createdAt_idx" ON "RewardRedemption"("status","createdAt");
ALTER TABLE "RewardRedemption" ADD CONSTRAINT "RewardRedemption_organizerId_fkey"
  FOREIGN KEY ("organizerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RewardRedemption" ADD CONSTRAINT "RewardRedemption_rewardKey_fkey"
  FOREIGN KEY ("rewardKey") REFERENCES "RewardCatalog"("key") ON DELETE CASCADE ON UPDATE CASCADE;

-- Seed default tiers
INSERT INTO "ImpactTier" ("id","name","minPoints","icon","color","rankOrder","isActive","createdAt","updatedAt")
VALUES
  ('tier_seedling','Seedling',0,'🌱','#84cc16',1,true,now(),now()),
  ('tier_sprout','Sprout',100,'🌿','#22c55e',2,true,now(),now()),
  ('tier_guardian','Guardian',300,'🛡️','#14b8a6',3,true,now(),now()),
  ('tier_champion','Champion',700,'🏆','#f59e0b',4,true,now(),now()),
  ('tier_legend','Legend',1500,'👑','#a855f7',5,true,now(),now())
ON CONFLICT ("name") DO NOTHING;

-- Seed reward catalog
INSERT INTO "RewardCatalog" ("id","key","name","description","requiredPoints","isActive","createdAt","updatedAt")
VALUES
  ('reward_featured_event','featured_event','Featured Event','Get homepage featured-event placement for your next event.',500,true,now(),now()),
  ('reward_verified_boost','verified_boost','Verification Fast-Track','Priority admin review for organizer verification.',800,true,now(),now()),
  ('reward_social_template','social_template','Social Shoutout Template','Unlock a personalized social media shoutout template.',300,true,now(),now())
ON CONFLICT ("key") DO NOTHING;

