-- AlterTable
ALTER TABLE "Patient" ADD COLUMN     "whatsappReminders" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Session" ADD COLUMN     "reminderSentAt" TIMESTAMP(3);

