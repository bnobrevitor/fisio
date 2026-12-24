import { formatInTimeZone, fromZonedTime } from 'date-fns-tz';
import { ptBR } from 'date-fns/locale';

export const TZ = 'America/Sao_Paulo';

/** 'YYYY-MM-DD' de hoje no fuso da clínica. */
export function todayISO(now = new Date()): string {
  return formatInTimeZone(now, TZ, 'yyyy-MM-dd');
}

/** Instante UTC de uma data+hora locais da clínica. */
export function localToUtc(dateISO: string, time = '00:00'): Date {
  return fromZonedTime(`${dateISO}T${time}:00`, TZ);
}

/** Intervalo [início, fim) em UTC cobrindo `days` dias locais a partir de dateISO. */
export function localRange(dateISO: string, days = 1): [Date, Date] {
  return [localToUtc(dateISO), localToUtc(addDaysISO(dateISO, days))];
}

export function addDaysISO(dateISO: string, days: number): string {
  const d = dateOnly(dateISO);
  d.setUTCDate(d.getUTCDate() + days);
  return dateOnlyToISO(d);
}

/** Campos @db.Date: guardados como meia-noite UTC. */
export function dateOnly(dateISO: string): Date {
  return new Date(`${dateISO}T00:00:00.000Z`);
}

export function dateOnlyToISO(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Dia da semana (0 = domingo) de uma data ISO. */
export function weekdayOf(dateISO: string): number {
  return dateOnly(dateISO).getUTCDay();
}

/** Segunda-feira da semana de dateISO. */
export function mondayOf(dateISO: string): string {
  const wd = weekdayOf(dateISO);
  return addDaysISO(dateISO, wd === 0 ? -6 : 1 - wd);
}

export function fmtTime(d: Date): string {
  return formatInTimeZone(d, TZ, 'HH:mm');
}

export function fmtLocal(d: Date, pattern: string): string {
  return formatInTimeZone(d, TZ, pattern, { locale: ptBR });
}

export function fmtDateOnly(d: Date, pattern = 'dd/MM/yyyy'): string {
  return formatInTimeZone(d, 'UTC', pattern, { locale: ptBR });
}

export function fmtDayISO(dateISO: string, pattern: string): string {
  return fmtDateOnly(dateOnly(dateISO), pattern);
}
