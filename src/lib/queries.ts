import { db } from './db';
import { consumes } from './domain';
import { dateOnly, localRange, todayISO } from './time';

/** Sessões de um intervalo de dias locais com o resumo de cada paciente para a agenda. */
export async function getAgenda(startISO: string, days: number) {
  const [from, to] = localRange(startISO, days);
  const sessions = await db.session.findMany({
    where: { startsAt: { gte: from, lt: to } },
    orderBy: { startsAt: 'asc' },
    include: { patient: { select: { id: true, name: true, phone: true, birthDate: true } }, package: { select: { totalSessions: true } } },
  });

  const patientIds = [...new Set(sessions.map((s) => s.patientId))];
  const packageIds = [...new Set(sessions.flatMap((s) => (s.packageId ? [s.packageId] : [])))];

  const [assessments, lastEvolutions, packageSessions] = await Promise.all([
    db.assessment.findMany({
      where: { patientId: { in: patientIds } },
      orderBy: { date: 'desc' },
      distinct: ['patientId'],
      select: { patientId: true, diagnosis: true },
    }),
    db.session.findMany({
      where: { patientId: { in: patientIds }, evolution: { isNot: null } },
      orderBy: { startsAt: 'desc' },
      distinct: ['patientId'],
      select: { patientId: true, evolution: { select: { painLevel: true, subjective: true, analysis: true } } },
    }),
    db.session.findMany({
      where: { packageId: { in: packageIds } },
      select: { packageId: true, startsAt: true, status: true, noShowCharged: true },
    }),
  ]);

  const diagnosis = new Map(assessments.map((a) => [a.patientId, a.diagnosis]));
  const evolution = new Map(lastEvolutions.map((s) => [s.patientId, s.evolution]));

  return sessions.map((s) => {
    // "Sessão N de M": sessões do pacote antes desta que contam (realizadas, falta cobrada ou ainda agendadas), + 1.
    const number = s.packageId
      ? packageSessions.filter(
          (p) =>
          p.packageId === s.packageId && p.startsAt < s.startsAt && (p.status === 'SCHEDULED' || consumes(p.status, p.noShowCharged)),
        ).length + 1
      : null;
    // Realizadas (ou falta cobrada) antes desta: o resto até N-1 está agendado.
    const usedBefore = s.packageId
      ? packageSessions.filter((p) => p.packageId === s.packageId && p.startsAt < s.startsAt && consumes(p.status, p.noShowCharged)).length
      : 0;
    return {
      ...s,
      packageLabel: s.package && number ? `Sessão ${number} de ${s.package.totalSessions}` : 'Avulsa',
      packageNumber: number,
      packageUsedBefore: usedBefore,
      packageTotal: s.package?.totalSessions ?? null,
      diagnosis: diagnosis.get(s.patientId) ?? null,
      lastEvolution: evolution.get(s.patientId) ?? null,
    };
  });
}

export type AgendaItem = Awaited<ReturnType<typeof getAgenda>>[number];

export async function countOverdue() {
  return db.charge.count({ where: { paidAt: null, dueDate: { lt: dateOnly(todayISO()) } } });
}

export async function getSettings() {
  return (await db.settings.findUnique({ where: { id: 1 } })) ?? (await db.settings.create({ data: { id: 1 } }));
}
