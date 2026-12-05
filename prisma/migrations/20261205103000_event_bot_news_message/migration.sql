CREATE TABLE "EventBotNewsMessage" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "telegramMessageId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EventBotNewsMessage_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "EventBotNewsMessage_eventId_userId_key" ON "EventBotNewsMessage"("eventId", "userId");

CREATE INDEX "EventBotNewsMessage_eventId_idx" ON "EventBotNewsMessage"("eventId");

ALTER TABLE "EventBotNewsMessage" ADD CONSTRAINT "EventBotNewsMessage_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "EventBotNewsMessage" ADD CONSTRAINT "EventBotNewsMessage_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
