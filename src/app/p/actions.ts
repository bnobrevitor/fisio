'use server';

import { revalidatePath } from 'next/cache';

import { z } from 'zod';

import { db } from '@/lib/db';
import { isPushEndpoint } from '@/lib/push-endpoint';
import { dateOnly, todayISO } from '@/lib/time';

// Ação PÚBLICA (sem login): o token é a única credencial. Só liga/desliga o dia de hoje,
// então o pior que um abuso faz é marcar ou desmarcar um dia (único por programa e dia).
export async function toggleDoneToday(token: string) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return;
  const p = await db.homeProgram.findUnique({ where: { token }, select: { id: true, revokedAt: true, patientId: true } });
  if (!p || p.revokedAt) return;
  const day = dateOnly(todayISO());
  const key = { programId_day: { programId: p.id, day } };
  const done = await db.programCheckin.findUnique({ where: key });
  if (done) await db.programCheckin.delete({ where: key });
  else await db.programCheckin.upsert({ where: key, create: { programId: p.id, day }, update: {} });
  revalidatePath(`/p/${token}`);
  revalidatePath(`/exercicios/${p.id}`);
  revalidatePath(`/pacientes/${p.patientId}`);
}

const subSchema = z.object({
  endpoint: z.string().max(1000).refine(isPushEndpoint),
  keys: z.object({ p256dh: z.string().min(1).max(200), auth: z.string().min(1).max(100) }),
});

async function programPatient(token: string) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return null;
  const p = await db.homeProgram.findUnique({ where: { token }, select: { revokedAt: true, patientId: true } });
  return p && !p.revokedAt ? p.patientId : null;
}

/** Ação PÚBLICA: inscreve este aparelho na notificação de lembrete das sessões do paciente dono do link. */
export async function subscribePush(token: string, raw: unknown): Promise<{ ok: boolean }> {
  const patientId = await programPatient(token);
  const sub = subSchema.safeParse(raw);
  if (!patientId || !sub.success) return { ok: false };
  const { endpoint, keys } = sub.data;
  await db.pushSubscription.upsert({
    where: { endpoint },
    create: { patientId, endpoint, p256dh: keys.p256dh, auth: keys.auth },
    update: { patientId, p256dh: keys.p256dh, auth: keys.auth },
  });
  // Até 5 aparelhos por paciente: um link vazado não enche a tabela.
  const extra = await db.pushSubscription.findMany({ where: { patientId }, orderBy: { createdAt: 'desc' }, skip: 5, select: { id: true } });
  if (extra.length) await db.pushSubscription.deleteMany({ where: { id: { in: extra.map((e) => e.id) } } });
  return { ok: true };
}

export async function unsubscribePush(token: string, endpoint: string): Promise<{ ok: boolean }> {
  const patientId = await programPatient(token);
  if (!patientId || typeof endpoint !== 'string') return { ok: false };
  await db.pushSubscription.deleteMany({ where: { patientId, endpoint } });
  return { ok: true };
}
