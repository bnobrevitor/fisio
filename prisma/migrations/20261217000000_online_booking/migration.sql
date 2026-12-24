-- AlterTable
ALTER TABLE "Session" ADD COLUMN     "approvedAt" TIMESTAMP(3),
ADD COLUMN     "requestedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Settings" ADD COLUMN     "bookingDays" INTEGER NOT NULL DEFAULT 14,
ADD COLUMN     "bookingEnabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "bufferMinutes" INTEGER NOT NULL DEFAULT 10,
ADD COLUMN     "minLeadHours" INTEGER NOT NULL DEFAULT 12,
ADD COLUMN     "slotIntervalMinutes" INTEGER NOT NULL DEFAULT 60;

-- CreateTable
CREATE TABLE "Availability" (
    "id" TEXT NOT NULL,
    "weekday" INTEGER NOT NULL,
    "startMinute" INTEGER NOT NULL,
    "endMinute" INTEGER NOT NULL,

    CONSTRAINT "Availability_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Blackout" (
    "id" TEXT NOT NULL,
    "startAt" TIMESTAMP(3) NOT NULL,
    "endAt" TIMESTAMP(3) NOT NULL,
    "reason" TEXT,

    CONSTRAINT "Blackout_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Availability_weekday_startMinute_key" ON "Availability"("weekday", "startMinute");

-- CreateIndex
CREATE INDEX "Blackout_startAt_endAt_idx" ON "Blackout"("startAt", "endAt");


-- Faixas válidas (a aplicação também valida).
ALTER TABLE "Availability" ADD CONSTRAINT "Availability_range_check"
  CHECK ("weekday" BETWEEN 0 AND 6 AND "startMinute" >= 0 AND "endMinute" <= 1440 AND "endMinute" > "startMinute");
ALTER TABLE "Blackout" ADD CONSTRAINT "Blackout_range_check" CHECK ("endAt" > "startAt");
ALTER TABLE "Settings" ADD CONSTRAINT "Settings_booking_check"
  CHECK ("slotIntervalMinutes" > 0 AND "bufferMinutes" >= 0 AND "minLeadHours" >= 0 AND "bookingDays" BETWEEN 1 AND 90);
