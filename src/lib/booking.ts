// Agendamento online: liga o motor de horários (slots.ts) aos dados do Fisio.
import type { Prisma } from '@prisma/client';

import { db } from './db';
import { getSettings } from './queries';
import { generateSlots, isSlotBookable, slotRejectionMessage, type Interval } from './slots';
import { TZ, addDaysISO, localRange, todayISO } from './time';

type Tx = Prisma.TransactionClient;

/** Pedidos online à espera de aprovação, somando todos os pacientes. */
export const MAX_PENDING_REQUESTS = 15;
// Mensagem única para os dois tetos: não revela se o telefone já é de um paciente.
const BUSY_MESSAGE = 'Não foi possível receber o pedido agora. Fale com a clínica pelo WhatsApp.';

/** Telefone para comparação: só dígitos, sem o DDI 55. */
function phoneKey(s: string) {
  const d = s.replace(/\D/g, '');
  return d.length > 11 && d.startsWith('55') ? d.slice(2) : d;
}

/** Nome para comparação: sem acento, sem caixa, espaços simples. */
export function normalizeName(s: string) {
  return s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

/** Tudo que o motor precisa, lido do banco. Sessões canceladas e faltas não ocupam horário. */
async function engineInput(client: Tx | typeof db, from: Date, to: Date) {
  const settings = await getSettings();
  const [availability, blackouts, sessions] = await Promise.all([
    client.availability.findMany({ select: { weekday: true, startMinute: true, endMinute: true } }),
    client.blackout.findMany({ where: { startAt: { lt: to }, endAt: { gt: from } }, select: { startAt: true, endAt: true } }),
    client.session.findMany({
      // Folga para pegar sessões que começam antes do intervalo e invadem o início.
      where: { status: { in: ['SCHEDULED', 'DONE'] }, startsAt: { gte: new Date(from.getTime() - 86400000), lt: to } },
      select: { startsAt: true, durationMinutes: true },
    }),
  ]);
  return {
    settings,
    input: {
      timeZone: TZ,
      serviceDurationMin: settings.defaultDurationMinutes,
      availability,
      blackouts: blackouts.map((b): Interval => ({ start: b.startAt, end: b.endAt })),
      appointments: sessions.map((s): Interval => ({
        start: s.startsAt,
        end: new Date(s.startsAt.getTime() + s.durationMinutes * 60000),
      })),
      slotIntervalMin: settings.slotIntervalMinutes,
      bufferMin: settings.bufferMinutes,
      minLeadTimeMin: settings.minLeadHours * 60,
    },
  };
}

/** Horários livres de hoje até `bookingDays` à frente, agrupados por dia. */
export async function getOpenSlots(now = new Date()) {
  const settings = await getSettings();
  if (!settings.bookingEnabled) return null;
  const fromDay = todayISO(now);
  const [from, to] = localRange(fromDay, settings.bookingDays);
  const { input } = await engineInput(db, from, to);
  return generateSlots({ ...input, fromDay, days: settings.bookingDays, now }).filter((d) => d.slots.length > 0);
}

/**
 * Grava o pedido de horário. Reconfere o horário dentro de uma transação com trava,
 * para dois pedidos simultâneos não pegarem o mesmo horário.
 */
export async function createBookingRequest(data: { name: string; phone: string; startsAt: Date }, now = new Date()) {
  return db.$transaction(async (tx) => {
    // Trava única do agendamento online: serializa pedidos concorrentes.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(4242)`;
    const settings = await getSettings();
    if (!settings.bookingEnabled) throw new Error('Agendamento online desativado');

    const lastDay = addDaysISO(todayISO(now), settings.bookingDays);
    const [, limit] = localRange(lastDay, 1);
    if (data.startsAt >= limit) throw new Error('Data fora do período de agendamento');

    const end = new Date(data.startsAt.getTime() + settings.defaultDurationMinutes * 60000);
    const { input } = await engineInput(tx, data.startsAt, end);
    const check = isSlotBookable({ start: data.startsAt, end }, { ...input, now });
    if (!check.ok) throw new Error(slotRejectionMessage[check.reason]);

    // Teto global de pedidos à espera: sem ele, telefones novos poderiam ocupar todos os horários.
    const pending = await tx.session.count({
      where: { requestedAt: { not: null }, approvedAt: null, status: 'SCHEDULED', startsAt: { gte: now } },
    });
    if (pending >= MAX_PENDING_REQUESTS) throw new Error(BUSY_MESSAGE);

    // Só liga a um paciente existente quando telefone E nome batem; senão entra como novo
    // (CPF a completar) e a clínica decide na aprovação. Quem sabe só o telefone não age em nome de outro.
    const digits = phoneKey(data.phone);
    const name = normalizeName(data.name);
    const candidates = await tx.patient.findMany({ where: { archivedAt: null }, select: { id: true, phone: true, name: true } });
    let patientId = candidates.find((p) => phoneKey(p.phone) === digits && normalizeName(p.name) === name)?.id;

    if (patientId) {
      const open = await tx.session.count({
        where: { patientId, requestedAt: { not: null }, approvedAt: null, status: 'SCHEDULED', startsAt: { gte: now } },
      });
      if (open >= 2) throw new Error(BUSY_MESSAGE);
    } else {
      patientId = (await tx.patient.create({ data: { name: data.name, phone: data.phone, cpf: '' } })).id;
    }

    return tx.session.create({
      data: {
        patientId,
        startsAt: data.startsAt,
        durationMinutes: settings.defaultDurationMinutes,
        priceCents: settings.defaultPriceCents,
        requestedAt: now,
      },
      select: { id: true, startsAt: true },
    });
  });
}
