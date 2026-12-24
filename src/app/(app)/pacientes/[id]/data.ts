import { chargeInclude } from '@/components/charges';
import { db } from '@/lib/db';
import { addDaysISO, dateOnly, todayISO } from '@/lib/time';

export async function getPatientFull(id: string) {
  return db.patient.findUnique({
    where: { id },
    include: {
      assessments: { orderBy: [{ date: 'desc' }, { createdAt: 'desc' }] },
      packages: {
        orderBy: { purchasedAt: 'desc' },
        include: { sessions: { select: { status: true, noShowCharged: true } } },
      },
      sessions: { orderBy: { startsAt: 'desc' }, include: { evolution: true } },
      charges: { orderBy: { dueDate: 'asc' }, include: chargeInclude },
      scaleResults: { orderBy: { date: 'asc' } },
      homePrograms: {
        orderBy: { createdAt: 'desc' },
        include: { _count: { select: { checkins: { where: { day: { gte: dateOnly(addDaysISO(todayISO(), -6)) } } } } } },
      },
      documents: { orderBy: { issuedAt: 'desc' } },
    },
  });
}

export type PatientFull = NonNullable<Awaited<ReturnType<typeof getPatientFull>>>;
