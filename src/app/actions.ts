'use server';

import { PaymentMethod, SessionStatus } from '@prisma/client';
import { randomBytes } from 'node:crypto';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';

import { requireUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { consumes, isValidCpf, packageUsage, parseMoney, recurrence, splitInstallments } from '@/lib/domain';
import { assessmentDataSchema, goalsSchema, readGoals } from '@/lib/clinical/assessment';
import { type Answers, SCALES_BY_KEY, scoreScale } from '@/lib/clinical/scales';
import { dateOnly, fmtLocal, localRange, localToUtc } from '@/lib/time';
import { getSettings } from '@/lib/queries';
import { sendEmail, sendWhatsApp } from '@/lib/reminders';

export type FormState = { error?: string; ok?: string } | null;

// Campos de formulário: string vazia vira undefined para os opcionais.
const opt = z.string().trim().transform((v) => v || undefined).optional();
const req = (msg: string) => z.string().trim().min(1, msg);
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data inválida');
const hhmm = z.string().regex(/^\d{2}:\d{2}$/, 'Horário inválido');

function fields(fd: FormData) {
  return Object.fromEntries(fd.entries()) as Record<string, string>;
}

function fail(e: unknown): FormState {
  if (e instanceof z.ZodError) return { error: e.issues[0]?.message ?? 'Dados inválidos' };
  if (e instanceof Error) return { error: e.message };
  return { error: 'Algo deu errado' };
}

function money(v: string | undefined, label: string): number {
  try {
    return parseMoney(v ?? '');
  } catch {
    throw new Error(`${label}: valor inválido`);
  }
}

// ---------------------------------------------------------------- Pacientes

const patientSchema = z.object({
  name: req('Informe o nome'),
  cpf: req('Informe o CPF').refine(isValidCpf, 'CPF inválido'),
  birthDate: opt.pipe(isoDate.optional()),
  sex: opt,
  phone: req('Informe o telefone'),
  email: opt.pipe(z.string().email('E-mail inválido').optional()),
  occupation: opt,
  guardianName: opt,
  emergencyContact: opt,
  address: opt,
  referredBy: opt,
  notes: opt,
});

export async function savePatient(id: string | null, _: FormState, fd: FormData): Promise<FormState> {
  await requireUser();
  let patientId = id;
  try {
    const p = patientSchema.parse(fields(fd));
    const data = {
      name: p.name,
      cpf: p.cpf.replace(/\D/g, ''),
      birthDate: p.birthDate ? dateOnly(p.birthDate) : null,
      sex: p.sex ?? null,
      phone: p.phone,
      email: p.email ?? null,
      occupation: p.occupation ?? null,
      guardianName: p.guardianName ?? null,
      emergencyContact: p.emergencyContact ?? null,
      address: p.address ?? null,
      referredBy: p.referredBy ?? null,
      notes: p.notes ?? null,
      autoReminders: fd.get('autoReminders') === 'on',
    };
    if (id) await db.patient.update({ where: { id }, data });
    else patientId = (await db.patient.create({ data })).id;
  } catch (e) {
    return fail(e);
  }
  revalidatePath('/', 'layout');
  redirect(`/pacientes/${patientId}`);
}

export async function setArchived(id: string, archived: boolean) {
  await requireUser();
  await db.patient.update({ where: { id }, data: { archivedAt: archived ? new Date() : null } });
  revalidatePath('/', 'layout');
  redirect(archived ? '/pacientes' : `/pacientes/${id}`);
}

// ---------------------------------------------------------------- Avaliação

const assessmentPayload = z.object({
  kind: z.enum(['INITIAL', 'REASSESSMENT', 'DISCHARGE']),
  template: z.enum(['ORTHO', 'SPINE', 'RESP', 'GENERAL']),
  date: isoDate,
  chiefComplaint: z.string().trim().max(2000),
  medicalDiagnosis: z.string().trim().max(500),
  diagnosis: req('Preencha o diagnóstico cinesiológico-funcional / condição na alta').max(5000),
  prognosis: z.string().trim().max(2000),
  plan: z.string().trim().max(5000),
  goals: z.array(z.object({ text: z.string().trim().max(300), achieved: z.boolean() })).max(20),
  data: assessmentDataSchema,
});

/** Cria ou atualiza avaliação/reavaliação/alta. Payload JSON vem do formulário cliente. */
export async function saveAssessment(
  patientId: string,
  assessmentId: string | null,
  _: FormState,
  fd: FormData,
): Promise<FormState> {
  await requireUser();
  try {
    const p = assessmentPayload.parse(JSON.parse(String(fd.get('payload') ?? '{}')));
    if (p.kind !== 'DISCHARGE' && !p.chiefComplaint) throw new Error('Informe a queixa principal');
    const data = {
      ...p,
      date: dateOnly(p.date),
      goals: goalsSchema.parse(p.goals.filter((g) => g.text)),
    };
    if (assessmentId) await db.assessment.update({ where: { id: assessmentId, patientId }, data });
    else await db.assessment.create({ data: { ...data, patientId } });
  } catch (e) {
    if (e instanceof SyntaxError) return { error: 'Dados do formulário inválidos' };
    return fail(e);
  }
  revalidatePath(`/pacientes/${patientId}`);
  redirect(`/pacientes/${patientId}?aba=prontuario`);
}

export async function toggleGoal(assessmentId: string, index: number) {
  await requireUser();
  const a = await db.assessment.findUniqueOrThrow({ where: { id: assessmentId } });
  const goals = readGoals(a.goals).map((g, i) => (i === index ? { ...g, achieved: !g.achieved } : g));
  await db.assessment.update({ where: { id: assessmentId }, data: { goals } });
  revalidatePath(`/pacientes/${a.patientId}`);
}

// ---------------------------------------------------------------- Escalas

export async function saveScale(patientId: string, scale: string, _: FormState, fd: FormData): Promise<FormState> {
  await requireUser();
  try {
    const def = SCALES_BY_KEY[scale];
    if (!def) throw new Error('Escala desconhecida');
    const date = isoDate.parse(fd.get('date'));
    const n = (v: FormDataEntryValue | null) =>
      v === null || v === '' ? undefined : Number(String(v).replace(',', '.'));
    const answers: Answers =
      def.kind === 'items'
        ? { items: (def.items ?? []).map((_, i) => n(fd.get(`item${i}`)) ?? null) }
        : def.kind === 'bilateral'
          ? { d: n(fd.get('d')), e: n(fd.get('e')) }
          : { value: n(fd.get('value')) };
    const score = scoreScale(scale, answers);
    await db.scaleResult.create({ data: { patientId, scale, date: dateOnly(date), answers, score } });
  } catch (e) {
    return fail(e);
  }
  revalidatePath(`/pacientes/${patientId}`);
  redirect(`/pacientes/${patientId}?aba=escalas`);
}

export async function deleteScale(id: string) {
  await requireUser();
  const r = await db.scaleResult.delete({ where: { id } });
  revalidatePath(`/pacientes/${r.patientId}`);
}

// ---------------------------------------------------------------- Evolução SOAP

const evolutionSchema = z.object({
  painLevel: opt
    .transform((v) => (v === undefined ? undefined : Number(v)))
    .pipe(z.number().int().min(0).max(10).optional()),
  subjective: z.string().trim().max(5000),
  objective: z.string().trim().max(5000),
  exercises: z.string().trim().max(5000),
  analysis: z.string().trim().max(5000),
  plan: z.string().trim().max(5000),
});

/** Salva a evolução; se já existia e mudou, guarda o conteúdo anterior como versão. */
export async function saveEvolution(sessionId: string, _: FormState, fd: FormData): Promise<FormState> {
  await requireUser();
  try {
    const v = evolutionSchema.parse(fields(fd));
    const procedures = fd.getAll('procedures').map(String).filter(Boolean).slice(0, 50);
    const data = {
      painLevel: v.painLevel ?? null,
      subjective: v.subjective,
      objective: v.objective,
      procedures,
      exercises: v.exercises,
      analysis: v.analysis,
      plan: v.plan,
    };
    await db.$transaction(async (tx) => {
      const old = await tx.evolution.findUnique({ where: { sessionId } });
      if (!old) {
        await tx.evolution.create({ data: { ...data, sessionId } });
        return;
      }
      const snapshot = {
        painLevel: old.painLevel,
        subjective: old.subjective,
        objective: old.objective,
        procedures: old.procedures,
        exercises: old.exercises,
        analysis: old.analysis,
        plan: old.plan,
      };
      if (JSON.stringify(snapshot) === JSON.stringify(data)) return;
      await tx.evolutionVersion.create({ data: { evolutionId: old.id, snapshot, writtenAt: old.updatedAt } });
      await tx.evolution.update({ where: { id: old.id }, data });
    });
  } catch (e) {
    return fail(e);
  }
  revalidatePath(`/sessoes/${sessionId}`);
  return { ok: 'Evolução salva' };
}

// ---------------------------------------------------------------- Pacotes

const packageSchema = z.object({
  totalSessions: z.coerce.number({ message: 'Nº de sessões inválido' }).int().min(1, 'Mínimo 1 sessão').max(200),
  price: req('Informe o preço'),
  installments: z.coerce.number().int().min(1, 'Mínimo 1 parcela').max(24, 'Máximo 24 parcelas'),
  purchasedAt: isoDate,
  expiresAt: opt.pipe(isoDate.optional()),
});

export async function createPackage(patientId: string, _: FormState, fd: FormData): Promise<FormState> {
  await requireUser();
  let packageId: string;
  try {
    const p = packageSchema.parse(fields(fd));
    const priceCents = money(p.price, 'Preço');
    const purchasedAt = dateOnly(p.purchasedAt);
    packageId = await db.$transaction(async (tx) => {
      const pkg = await tx.package.create({
        data: {
          patientId,
          totalSessions: p.totalSessions,
          priceCents,
          purchasedAt,
          expiresAt: p.expiresAt ? dateOnly(p.expiresAt) : null,
        },
      });
      await tx.charge.createMany({
        data: splitInstallments(priceCents, p.installments, purchasedAt).map((i) => ({
          ...i,
          patientId,
          packageId: pkg.id,
        })),
      });
      return pkg.id;
    });
  } catch (e) {
    return fail(e);
  }
  revalidatePath(`/pacientes/${patientId}`);
  redirect(`/pacientes/${patientId}/agendar?pacote=${packageId}`);
}

// ---------------------------------------------------------------- Agenda

const scheduleSchema = z.object({
  packageId: opt,
  startDate: isoDate,
  time: hhmm,
  count: z.coerce.number().int().min(1, 'Mínimo 1 sessão').max(200, 'Máximo 200 sessões'),
  duration: z.coerce.number().int().min(5, 'Duração inválida').max(480),
  price: opt,
});

/** patientId null = veio da agenda: paciente no form, pacote ativo automático, volta para a agenda do dia. */
export async function scheduleSessions(boundPatientId: string | null, _: FormState, fd: FormData): Promise<FormState> {
  await requireUser();
  const fromAgenda = boundPatientId === null;
  const patientId = boundPatientId ?? String(fd.get('patientId') ?? '');
  let day = '';
  try {
    if (!patientId) throw new Error('Escolha o paciente');
    const s = scheduleSchema.parse(fields(fd));
    day = s.startDate;
    if (fromAgenda && fd.get('usePackage') === '1') {
      const pkgs = await db.package.findMany({
        where: { patientId },
        orderBy: { purchasedAt: 'asc' },
        include: { sessions: { select: { status: true, noShowCharged: true } } },
      });
      s.packageId = pkgs.find((p) => packageUsage(p.totalSessions, p.sessions).unbooked > 0)?.id;
    }
    const weekdays = fd.getAll('weekdays').map(Number).filter((n) => n >= 0 && n <= 6);
    const dates = weekdays.length
      ? recurrence(s.startDate, weekdays, s.time, s.count)
      : [localToUtc(s.startDate, s.time)];

    let priceCents: number | null = null;
    if (s.packageId) {
      const pkg = await db.package.findFirst({
        where: { id: s.packageId, patientId },
        include: { sessions: { select: { status: true, noShowCharged: true } } },
      });
      if (!pkg) throw new Error('Pacote não encontrado');
      const { unbooked } = packageUsage(pkg.totalSessions, pkg.sessions);
      if (dates.length > unbooked)
        throw new Error(`O pacote só tem ${Math.max(unbooked, 0)} sessão(ões) sem agendar`);
    } else {
      priceCents = money(s.price, 'Preço da sessão');
    }

    await db.session.createMany({
      data: dates.map((startsAt) => ({
        patientId,
        packageId: s.packageId ?? null,
        startsAt,
        durationMinutes: s.duration,
        priceCents,
      })),
    });
  } catch (e) {
    return fail(e);
  }
  revalidatePath('/', 'layout');
  redirect(fromAgenda ? `/agenda?d=${day}` : `/pacientes/${patientId}`);
}

const rescheduleSchema = z.object({
  date: isoDate,
  time: hhmm,
  duration: z.coerce.number().int().min(5).max(480),
});

export async function rescheduleSession(sessionId: string, _: FormState, fd: FormData): Promise<FormState> {
  await requireUser();
  try {
    const r = rescheduleSchema.parse(fields(fd));
    await db.session.update({
      where: { id: sessionId },
      data: { startsAt: localToUtc(r.date, r.time), durationMinutes: r.duration },
    });
  } catch (e) {
    return fail(e);
  }
  revalidatePath('/', 'layout');
  return { ok: 'Sessão remarcada' };
}

/**
 * Muda o desfecho da sessão. Na avulsa, mantém a cobrança em sincronia:
 * cria quando passa a consumir, apaga quando deixa de consumir (só se não paga).
 */
export async function setOutcome(sessionId: string, _: FormState, fd: FormData): Promise<FormState> {
  await requireUser();
  try {
    // "NO_SHOW_CHARGED" vem do botão "Falta cobrada".
    const raw = String(fd.get('status'));
    const status = z.enum(SessionStatus).parse(raw === 'NO_SHOW_CHARGED' ? 'NO_SHOW' : raw);
    const noShowCharged = raw === 'NO_SHOW_CHARGED';
    await db.$transaction(async (tx) => {
      const s = await tx.session.findUniqueOrThrow({ where: { id: sessionId }, include: { charge: true } });
      const needsCharge = !s.packageId && consumes(status, noShowCharged);
      if (s.charge && !needsCharge) {
        if (s.charge.paidAt) throw new Error('A cobrança desta sessão já foi paga. Estorne o pagamento antes.');
        await tx.charge.delete({ where: { id: s.charge.id } });
      }
      if (needsCharge && !s.charge) {
        await tx.charge.create({
          data: {
            patientId: s.patientId,
            sessionId: s.id,
            amountCents: s.priceCents ?? 0,
            dueDate: dateOnly(fmtLocal(s.startsAt, 'yyyy-MM-dd')),
          },
        });
      }
      await tx.session.update({ where: { id: sessionId }, data: { status, noShowCharged } });
    });
  } catch (e) {
    return fail(e);
  }
  revalidatePath('/', 'layout');
  return { ok: 'Desfecho salvo' };
}

// ---------------------------------------------------------------- Financeiro

const paySchema = z.object({
  paidAt: isoDate,
  method: z.enum(PaymentMethod, { message: 'Escolha a forma de pagamento' }),
});

export async function payCharge(chargeId: string, _: FormState, fd: FormData): Promise<FormState> {
  await requireUser();
  try {
    const p = paySchema.parse(fields(fd));
    await db.charge.update({ where: { id: chargeId }, data: { paidAt: dateOnly(p.paidAt), paymentMethod: p.method } });
  } catch (e) {
    return fail(e);
  }
  revalidatePath('/', 'layout');
  return { ok: 'Pagamento registrado' };
}

export async function unpayCharge(chargeId: string) {
  await requireUser();
  await db.charge.update({ where: { id: chargeId }, data: { paidAt: null, paymentMethod: null } });
  revalidatePath('/', 'layout');
}

const chargeEditSchema = z.object({ amount: req('Informe o valor'), dueDate: isoDate });

export async function updateCharge(chargeId: string, _: FormState, fd: FormData): Promise<FormState> {
  await requireUser();
  try {
    const c = chargeEditSchema.parse(fields(fd));
    const charge = await db.charge.findUniqueOrThrow({ where: { id: chargeId } });
    if (charge.paidAt) throw new Error('Cobrança já paga: estorne antes de editar');
    await db.charge.update({
      where: { id: chargeId },
      data: { amountCents: money(c.amount, 'Valor'), dueDate: dateOnly(c.dueDate) },
    });
  } catch (e) {
    return fail(e);
  }
  revalidatePath('/', 'layout');
  return { ok: 'Cobrança atualizada' };
}

// ---------------------------------------------------------------- Configurações

const settingsSchema = z.object({
  therapistName: z.string().trim(),
  therapistCpf: z.string().trim().refine((v) => !v || isValidCpf(v), 'CPF inválido'),
  crefito: z.string().trim(),
  clinicName: z.string().trim(),
  clinicAddress: z.string().trim(),
  clinicPhone: z.string().trim(),
  defaultPrice: z.string(),
  defaultDurationMinutes: z.coerce.number().int().min(5, 'Duração inválida').max(480),
  dayStartHour: z.coerce.number().int().min(0).max(23),
  dayEndHour: z.coerce.number().int().min(1).max(24),
}).refine((s) => s.dayEndHour > s.dayStartHour, 'O fim do expediente precisa ser depois do início');

export async function saveSettings(_: FormState, fd: FormData): Promise<FormState> {
  await requireUser();
  try {
    const { defaultPrice, ...s } = settingsSchema.parse(fields(fd));
    const data = { ...s, therapistCpf: s.therapistCpf.replace(/\D/g, ''), defaultPriceCents: money(defaultPrice || '0', 'Preço') };
    await db.settings.upsert({ where: { id: 1 }, create: { id: 1, ...data }, update: data });
  } catch (e) {
    return fail(e);
  }
  revalidatePath('/', 'layout');
  return { ok: 'Configurações salvas' };
}

// ---------------------------------------------------------------- Agendamento online

const toMinute = (v: string) => {
  const [h, m] = v.split(':').map(Number);
  return h * 60 + m;
};

const bookingSchema = z.object({
  slotIntervalMinutes: z.coerce.number().int().min(10, 'Intervalo mínimo de 10 min').max(240),
  bufferMinutes: z.coerce.number().int().min(0).max(120),
  minLeadHours: z.coerce.number().int().min(0).max(168),
  bookingDays: z.coerce.number().int().min(1, 'Mínimo de 1 dia').max(90, 'Máximo de 90 dias'),
});

/** Liga/desliga o agendamento online e troca a grade semanal inteira. */
export async function saveBooking(_: FormState, fd: FormData): Promise<FormState> {
  await requireUser();
  try {
    const b = bookingSchema.parse(fields(fd));
    const rules: { weekday: number; startMinute: number; endMinute: number }[] = [];
    for (let d = 0; d < 7; d++) {
      for (let i = 0; i < 2; i++) {
        const start = String(fd.get(`w${d}_${i}_start`) ?? '');
        const end = String(fd.get(`w${d}_${i}_end`) ?? '');
        if (!start && !end) continue;
        if (!/^\d{2}:\d{2}$/.test(start) || !/^\d{2}:\d{2}$/.test(end)) throw new Error('Preencha início e fim de cada período');
        const r = { weekday: d, startMinute: toMinute(start), endMinute: toMinute(end) };
        if (r.endMinute <= r.startMinute) throw new Error('O fim do período precisa ser depois do início');
        rules.push(r);
      }
    }
    const enabled = fd.get('bookingEnabled') === 'on';
    if (enabled && rules.length === 0) throw new Error('Defina pelo menos um período de atendimento');
    await db.$transaction([
      db.availability.deleteMany(),
      db.availability.createMany({ data: rules }),
      db.settings.upsert({ where: { id: 1 }, create: { id: 1, ...b, bookingEnabled: enabled }, update: { ...b, bookingEnabled: enabled } }),
    ]);
  } catch (e) {
    return fail(e);
  }
  revalidatePath('/', 'layout');
  return { ok: 'Agendamento online salvo' };
}

const blackoutSchema = z.object({ from: isoDate, to: isoDate, reason: opt });

export async function addBlackout(_: FormState, fd: FormData): Promise<FormState> {
  await requireUser();
  try {
    const b = blackoutSchema.parse(fields(fd));
    if (b.to < b.from) throw new Error('A data final vem antes da inicial');
    // Dias inteiros, do início do primeiro ao fim do último (fuso da clínica).
    const [startAt] = localRange(b.from);
    const [, endAt] = localRange(b.to);
    await db.blackout.create({ data: { startAt, endAt, reason: b.reason } });
  } catch (e) {
    return fail(e);
  }
  revalidatePath('/configuracoes');
  return { ok: 'Bloqueio adicionado' };
}

export async function removeBlackout(id: string) {
  await requireUser();
  await db.blackout.delete({ where: { id } });
  revalidatePath('/configuracoes');
}

/** Aceita o pedido online. Se o paciente tem pacote com sessões livres, a sessão entra nele. */
export async function approveRequest(sessionId: string) {
  await requireUser();
  const s = await db.session.findUniqueOrThrow({ where: { id: sessionId }, select: { patientId: true, approvedAt: true, requestedAt: true } });
  if (!s.requestedAt || s.approvedAt) return;
  const pkgs = await db.package.findMany({
    where: { patientId: s.patientId },
    orderBy: { purchasedAt: 'asc' },
    include: { sessions: { select: { status: true, noShowCharged: true } } },
  });
  const pkg = pkgs.find((p) => packageUsage(p.totalSessions, p.sessions).unbooked > 0);
  await db.session.update({
    where: { id: sessionId },
    data: { approvedAt: new Date(), ...(pkg ? { packageId: pkg.id, priceCents: null } : {}) },
  });
  revalidatePath('/', 'layout');
}

/** Recusa o pedido: a sessão vira cancelada e o horário volta a ficar livre. */
export async function declineRequest(sessionId: string) {
  await requireUser();
  await db.session.updateMany({
    where: { id: sessionId, requestedAt: { not: null }, approvedAt: null, status: 'SCHEDULED' },
    data: { status: 'CANCELLED' },
  });
  revalidatePath('/', 'layout');
}

// ---------------------------------------------------------------- Agenda: confirmação

export async function toggleConfirmed(sessionId: string) {
  await requireUser();
  const s = await db.session.findUniqueOrThrow({ where: { id: sessionId }, select: { confirmedAt: true } });
  await db.session.update({ where: { id: sessionId }, data: { confirmedAt: s.confirmedAt ? null : new Date() } });
  revalidatePath('/', 'layout');
}

// ---------------------------------------------------------------- Exercícios para casa

const programItem = z.object({
  key: z.string().max(60).optional(),
  name: z.string().trim().min(1, 'Exercício sem nome').max(120),
  sets: z.string().trim().max(20),
  reps: z.string().trim().max(20),
  hold: z.string().trim().max(20),
  frequency: z.string().trim().max(60),
  notes: z.string().trim().max(500),
  video: z
    .string()
    .trim()
    .max(500)
    .refine((v) => v === '' || (/^https:\/\//i.test(v) && URL.canParse(v)), 'O link do vídeo precisa começar com https://')
    .optional(),
});
const programPayload = z.object({
  title: req('Dê um título ao programa').max(120),
  notes: z.string().trim().max(2000),
  items: z.array(programItem).min(1, 'Adicione pelo menos um exercício').max(40),
});

export async function saveHomeProgram(patientId: string, _: FormState, fd: FormData): Promise<FormState> {
  await requireUser();
  let id: string;
  try {
    const p = programPayload.parse(JSON.parse(String(fd.get('payload') ?? '{}')));
    // Token aleatório de 192 bits: o link do paciente não é adivinhável.
    const token = randomBytes(24).toString('base64url');
    id = (await db.homeProgram.create({ data: { ...p, patientId, token } })).id;
  } catch (e) {
    if (e instanceof SyntaxError) return { error: 'Dados do formulário inválidos' };
    return fail(e);
  }
  revalidatePath(`/pacientes/${patientId}`);
  redirect(`/exercicios/${id}`);
}

export async function revokeHomeProgram(id: string) {
  await requireUser();
  const p = await db.homeProgram.update({ where: { id }, data: { revokedAt: new Date() } });
  revalidatePath(`/exercicios/${id}`);
  revalidatePath(`/pacientes/${p.patientId}`);
}

// ---------------------------------------------------------------- Documentos

const documentSchema = z.object({
  kind: z.enum(['ATTESTATION', 'ATTENDANCE', 'REPORT', 'CONSENT']),
  title: req('Informe o título').max(120),
  body: req('O documento está vazio').max(20000),
  issuedAt: isoDate,
});

export async function saveDocument(patientId: string, _: FormState, fd: FormData): Promise<FormState> {
  await requireUser();
  let id: string;
  try {
    const d = documentSchema.parse(fields(fd));
    id = (await db.document.create({ data: { ...d, issuedAt: dateOnly(d.issuedAt), patientId } })).id;
  } catch (e) {
    return fail(e);
  }
  revalidatePath(`/pacientes/${patientId}`);
  redirect(`/documentos/${id}`);
}

// ---------------------------------------------------------------- Despesas

const expenseSchema = z.object({
  date: isoDate,
  description: req('Informe a descrição').max(200),
  category: req('Escolha a categoria').max(60),
  amount: req('Informe o valor'),
});

export async function saveExpense(_: FormState, fd: FormData): Promise<FormState> {
  await requireUser();
  try {
    const e = expenseSchema.parse(fields(fd));
    await db.expense.create({
      data: { date: dateOnly(e.date), description: e.description, category: e.category, amountCents: money(e.amount, 'Valor') },
    });
  } catch (e) {
    return fail(e);
  }
  revalidatePath('/financeiro');
  return { ok: 'Despesa lançada' };
}

export async function deleteExpense(id: string) {
  await requireUser();
  await db.expense.delete({ where: { id } });
  revalidatePath('/financeiro');
}

/** Ajustes: manda uma mensagem de teste para o telefone da clínica pelo servidor de WhatsApp. */
export async function sendTestReminder(_: FormState, _fd: FormData): Promise<FormState> {
  await requireUser();
  try {
    const s = await getSettings();
    if (!s.clinicPhone) throw new Error('Preencha o telefone da clínica em Ajustes para receber o teste');
    await sendWhatsApp(s.clinicPhone, 'Teste do Fisio: os lembretes automáticos pelo WhatsApp estão funcionando.');
  } catch (e) {
    return fail(e);
  }
  return { ok: 'Mensagem de teste enviada para o telefone da clínica' };
}

/** Ajustes: manda um e-mail de teste para o próprio remetente configurado (SMTP_FROM). */
export async function sendTestEmail(_: FormState, _fd: FormData): Promise<FormState> {
  await requireUser();
  try {
    const from = process.env.SMTP_FROM ?? '';
    const to = from.match(/<([^>]+)>/)?.[1] ?? from;
    await sendEmail(to, 'Teste do Fisio', 'Os lembretes automáticos por e-mail estão funcionando.');
  } catch (e) {
    return fail(e);
  }
  return { ok: 'E-mail de teste enviado para o remetente configurado' };
}
