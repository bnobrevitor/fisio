-- CreateTable
CREATE TABLE "ProgramCheckin" (
    "id" TEXT NOT NULL,
    "programId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProgramCheckin_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ProgramCheckin_programId_day_key" ON "ProgramCheckin"("programId", "day");

-- AddForeignKey
ALTER TABLE "ProgramCheckin" ADD CONSTRAINT "ProgramCheckin_programId_fkey" FOREIGN KEY ("programId") REFERENCES "HomeProgram"("id") ON DELETE CASCADE ON UPDATE CASCADE;

