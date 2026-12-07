CREATE TABLE "ActivityEvent" (
  "id" TEXT PRIMARY KEY,
  "session" TEXT NOT NULL,
  "event" TEXT NOT NULL,
  "page" TEXT NOT NULL,
  "device" TEXT NOT NULL,
  "seconds" INTEGER NOT NULL DEFAULT 0 CHECK ("seconds" BETWEEN 0 AND 1800),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "ActivityEvent_createdAt_idx" ON "ActivityEvent"("createdAt");

CREATE TABLE "Feedback" (
  "id" TEXT PRIMARY KEY,
  "category" TEXT NOT NULL,
  "rating" INTEGER NOT NULL CHECK ("rating" BETWEEN 1 AND 5),
  "message" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "Feedback_createdAt_idx" ON "Feedback"("createdAt");
