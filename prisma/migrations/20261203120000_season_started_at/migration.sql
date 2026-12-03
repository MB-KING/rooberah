ALTER TABLE "Community" ADD COLUMN "seasonStartedAt" TIMESTAMP(3);

CREATE TABLE "Season" (
    "id" TEXT NOT NULL,
    "communityId" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL,
    "endedAt" TIMESTAMP(3) NOT NULL,
    "events" INTEGER NOT NULL,
    "attendances" INTEGER NOT NULL,
    "newcomers" INTEGER NOT NULL,
    "leaders" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Season_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Season_communityId_endedAt_idx" ON "Season"("communityId", "endedAt");

ALTER TABLE "Season" ADD CONSTRAINT "Season_communityId_fkey" FOREIGN KEY ("communityId") REFERENCES "Community"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
