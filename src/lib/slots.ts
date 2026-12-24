import {
  addDaysToDayKey,
  dayKeyInTimeZone,
  instantFromWallClock,
  MINUTES_PER_DAY,
  weekdayOfDayKey,
  type DayKey,
} from '@/lib/slot-time';

/**
 * Motor de slots.
 *
 * Função pura: recebe tudo de que precisa por parâmetro e não toca em banco,
 * relógio nem `Date.now()`. Isso não é purismo — é o que torna os casos de
 * borda testáveis. Cada regra abaixo existe porque a ausência dela produz um
 * bug específico e conhecido de sistema de agenda.
 *
 * O cálculo, em ordem:
 *   1. Expandir a grade semanal nos dias pedidos → janelas de atendimento
 *      (em instantes UTC, resolvendo hora de parede no fuso do profissional).
 *   2. Subtrair os bloqueios.
 *   3. Subtrair os agendamentos ativos, cada um inflado pelo buffer.
 *   4. Varrer as janelas restantes de `slotInterval` em `slotInterval`,
 *      mantendo só os inícios em que o serviço INTEIRO cabe.
 *   5. Descartar o que está antes de agora + antecedência mínima.
 *
 * Detalhe que decide a corretude do resto: o buffer é aplicado ao BLOQUEIO,
 * não ao slot. Um atendimento das 10:00 às 11:00 com 10 min de folga ocupa
 * 10:00–11:10. Se aplicássemos o buffer ao slot candidato, um serviço logo
 * antes de outro exigiria folga que não existe no fim do expediente.
 */

export type Interval = { start: Date; end: Date };

export type AvailabilityRule = {
  /** 0 = domingo … 6 = sábado. */
  weekday: number;
  /** Minutos desde 00:00 no fuso do profissional. */
  startMinute: number;
  endMinute: number;
};

export type SlotEngineInput = {
  /** Primeiro dia da grade (data-calendário no fuso do profissional). */
  fromDay: DayKey;
  /** Quantidade de dias a gerar, incluindo `fromDay`. */
  days: number;
  /** IANA tz do profissional — é nele que a grade semanal é interpretada. */
  timeZone: string;
  /** Duração do serviço, em minutos. */
  serviceDurationMin: number;
  /** Grade semanal. Múltiplas janelas no mesmo dia são permitidas. */
  availability: AvailabilityRule[];
  /** Bloqueios (férias etc.), em instantes UTC. */
  blackouts: Interval[];
  /** Agendamentos ativos do profissional, em instantes UTC. */
  appointments: Interval[];
  /** Passo entre inícios de slot oferecidos. */
  slotIntervalMin: number;
  /** Folga obrigatória depois de cada atendimento. */
  bufferMin: number;
  /** Antecedência mínima para agendar. */
  minLeadTimeMin: number;
  /** "Agora" — parâmetro, não `new Date()`, para o cálculo ser determinístico. */
  now: Date;
};

export type Slot = {
  start: Date;
  end: Date;
};

export type DaySlots = {
  day: DayKey;
  slots: Slot[];
};

const MS_PER_MINUTE = 60_000;

/** Gera a grade de horários livres, agrupada por dia. */
export function generateSlots(input: SlotEngineInput): DaySlots[] {
  const {
    fromDay,
    days,
    timeZone,
    serviceDurationMin,
    availability,
    blackouts,
    appointments,
    slotIntervalMin,
    bufferMin,
    minLeadTimeMin,
    now,
  } = input;

  // Entradas degeneradas devolvem grade vazia em vez de laço infinito. As
  // CHECK constraints do banco já impedem esses valores, mas o motor é
  // chamado com dados de fora em testes e no futuro pode ser reusado.
  if (serviceDurationMin <= 0 || slotIntervalMin <= 0 || days <= 0) return [];

  const earliestStart = new Date(now.getTime() + minLeadTimeMin * MS_PER_MINUTE);

  // Bloqueios e agendamentos são normalizados uma vez só: o buffer infla o
  // agendamento, não o bloqueio (bloqueio já é um período fechado por si).
  const busy = mergeIntervals([
    ...blackouts.map(clone),
    ...appointments.map((a) => ({
      start: a.start,
      end: new Date(a.end.getTime() + bufferMin * MS_PER_MINUTE),
    })),
  ]);

  const result: DaySlots[] = [];

  for (let offset = 0; offset < days; offset++) {
    const day = addDaysToDayKey(fromDay, offset);
    const weekday = weekdayOfDayKey(day);

    const windows = availability
      .filter((rule) => rule.weekday === weekday)
      .map((rule) => toInstantWindow(day, rule, timeZone))
      .filter((w): w is Interval => w !== null);

    // Janelas do mesmo dia podem se tocar (09:00–12:00 e 12:00–18:00);
    // uni-las evita perder o slot que atravessa a emenda.
    const openWindows = mergeIntervals(windows);

    const slots: Slot[] = [];

    for (const window of openWindows) {
      for (const slot of walkWindow(window, serviceDurationMin, slotIntervalMin)) {
        if (slot.start < earliestStart) continue;
        // A grade é ancorada na janela de disponibilidade ORIGINAL, e os
        // candidatos ocupados são descartados depois. Ancorar nas sobras da
        // subtração deslocaria a grade a cada agendamento: um compromisso
        // 10:30–11:30 faria os horários virarem 11:30, 12:30, 13:30… em vez
        // de continuarem na hora cheia que o profissional configurou.
        if (busy.some((b) => overlaps(slot, b))) continue;
        slots.push(slot);
      }
    }

    slots.sort((a, b) => a.start.getTime() - b.start.getTime());
    result.push({ day, slots });
  }

  return result;
}

/**
 * Converte uma regra semanal na janela de instantes daquele dia.
 *
 * `endMinute === 1440` significa meia-noite do dia seguinte; resolver isso
 * como minuto 0 do próximo dia (em vez de 1440 do atual) é o que faz o
 * cálculo continuar certo na virada do horário de verão.
 */
function toInstantWindow(day: DayKey, rule: AvailabilityRule, timeZone: string): Interval | null {
  const start = instantFromWallClock(day, rule.startMinute, timeZone);

  const end =
    rule.endMinute >= MINUTES_PER_DAY
      ? instantFromWallClock(addDaysToDayKey(day, 1), rule.endMinute - MINUTES_PER_DAY, timeZone)
      : instantFromWallClock(day, rule.endMinute, timeZone);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;

  // Numa virada de DST que pula uma hora inteira, a janela pode colapsar.
  if (end <= start) return null;

  return { start, end };
}

/**
 * Percorre uma janela livre gerando inícios de slot.
 *
 * A grade é ancorada na hora de parede do início da janela, não em múltiplos
 * de `slotInterval` desde a meia-noite: um expediente que começa 09:10 com
 * intervalo de 30 min deve oferecer 09:10, 09:40, 10:10 — e não 09:30, 10:00.
 *
 * O avanço é feito em instantes (aritmética de milissegundos), então uma
 * transição de horário de verão no meio do expediente não gera nem buraco nem
 * slot duplicado: o relógio de parede pula, a linha do tempo não.
 */
function* walkWindow(
  window: Interval,
  durationMin: number,
  slotIntervalMin: number,
): Generator<Slot> {
  const durationMs = durationMin * MS_PER_MINUTE;
  const stepMs = slotIntervalMin * MS_PER_MINUTE;

  const windowEnd = window.end.getTime();

  for (let t = window.start.getTime(); t + durationMs <= windowEnd; t += stepMs) {
    yield { start: new Date(t), end: new Date(t + durationMs) };
  }
}

// ---------------------------------------------------------------------------
// Álgebra de intervalos
// ---------------------------------------------------------------------------

function clone(i: Interval): Interval {
  return { start: new Date(i.start.getTime()), end: new Date(i.end.getTime()) };
}

/**
 * Une intervalos que se sobrepõem ou se encostam.
 *
 * Sem isso, subtrair dois agendamentos adjacentes deixaria uma janela de
 * duração zero entre eles, e o resto do cálculo teria que lidar com lixo.
 */
export function mergeIntervals(intervals: Interval[]): Interval[] {
  const valid = intervals.filter((i) => i.end > i.start);
  if (valid.length === 0) return [];

  const sorted = [...valid].sort((a, b) => a.start.getTime() - b.start.getTime());
  const merged: Interval[] = [clone(sorted[0])];

  for (const current of sorted.slice(1)) {
    const last = merged[merged.length - 1];

    // `>=` também funde intervalos que só se tocam (10:00–11:00 e 11:00–12:00).
    if (current.start.getTime() <= last.end.getTime()) {
      if (current.end > last.end) last.end = new Date(current.end.getTime());
    } else {
      merged.push(clone(current));
    }
  }

  return merged;
}

/** Dois intervalos se sobrepõem? Fim exclusivo. */
export function overlaps(a: Interval, b: Interval): boolean {
  return a.start < b.end && a.end > b.start;
}

/**
 * Um horário específico é válido para agendar?
 *
 * A UI usa `generateSlots` para MOSTRAR opções; esta função reconfere um
 * horário escolhido antes de gravar. São checagens diferentes: entre ver a
 * grade e clicar em "confirmar", a agenda pode ter mudado.
 *
 * No Fisio a corrida é impedida pela trava pg_advisory_xact_lock em
 * createBookingRequest (lib/booking.ts); não há EXCLUDE constraint no banco.
 */
export function isSlotBookable(
  candidate: Interval,
  input: Omit<SlotEngineInput, 'fromDay' | 'days' | 'serviceDurationMin'> & {
    serviceDurationMin: number;
  },
): { ok: true } | { ok: false; reason: SlotRejection } {
  const { timeZone, minLeadTimeMin, now, bufferMin, blackouts, appointments } = input;

  if (candidate.end <= candidate.start) return { ok: false, reason: 'INVALID_RANGE' };

  const earliestStart = new Date(now.getTime() + minLeadTimeMin * MS_PER_MINUTE);
  if (candidate.start < earliestStart) return { ok: false, reason: 'TOO_SOON' };

  const day = dayKeyInTimeZone(candidate.start, timeZone);
  const weekday = weekdayOfDayKey(day);

  const windows = mergeIntervals(
    input.availability
      .filter((r) => r.weekday === weekday)
      .map((r) => toInstantWindow(day, r, timeZone))
      .filter((w): w is Interval => w !== null),
  );

  const window = windows.find((w) => candidate.start >= w.start && candidate.end <= w.end);
  if (!window) return { ok: false, reason: 'OUTSIDE_AVAILABILITY' };

  // Só os inícios que a grade oferece (ancorada no início da janela, como walkWindow):
  // um horário "quebrado" ocuparia dois horários oferecidos de uma vez.
  const offsetMs = candidate.start.getTime() - window.start.getTime();
  if (offsetMs % (input.slotIntervalMin * MS_PER_MINUTE) !== 0) return { ok: false, reason: 'OFF_GRID' };

  if (blackouts.some((b) => overlaps(candidate, b))) {
    return { ok: false, reason: 'BLACKOUT' };
  }

  const busy = appointments.map((a) => ({
    start: a.start,
    end: new Date(a.end.getTime() + bufferMin * MS_PER_MINUTE),
  }));

  if (busy.some((b) => overlaps(candidate, b))) {
    return { ok: false, reason: 'TAKEN' };
  }

  return { ok: true };
}

export type SlotRejection =
  | 'INVALID_RANGE'
  | 'TOO_SOON'
  | 'OUTSIDE_AVAILABILITY'
  | 'OFF_GRID'
  | 'BLACKOUT'
  | 'TAKEN';

export const slotRejectionMessage: Record<SlotRejection, string> = {
  INVALID_RANGE: 'Horário inválido.',
  TOO_SOON: 'Esse horário está dentro do prazo mínimo de antecedência.',
  OUTSIDE_AVAILABILITY: 'Não há atendimento nesse horário.',
  OFF_GRID: 'Escolha um dos horários oferecidos.',
  BLACKOUT: 'Sem atendimento nesse período.',
  TAKEN: 'Esse horário já está ocupado.',
};
