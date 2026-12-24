// Utilitários de fuso do motor de horários (vindos do Agendafácil). Aceitam qualquer fuso,
// o que mantém o motor testável; no Fisio é sempre TZ (America/Sao_Paulo).
import { formatInTimeZone, fromZonedTime } from 'date-fns-tz';

export const MINUTES_PER_DAY = 1440;

/** Data-calendário 'YYYY-MM-DD'. */
export type DayKey = string;

export function dayKeyInTimeZone(instant: Date, timeZone: string): DayKey {
  return formatInTimeZone(instant, timeZone, 'yyyy-MM-dd');
}

export function instantFromWallClock(dayKey: DayKey, minuteOfDay: number, timeZone: string): Date {
  const hh = String(Math.floor(minuteOfDay / 60)).padStart(2, '0');
  const mm = String(minuteOfDay % 60).padStart(2, '0');
  return fromZonedTime(`${dayKey} ${hh}:${mm}:00`, timeZone);
}

export function weekdayOfDayKey(dayKey: DayKey): number {
  const [y, m, d] = dayKey.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function addDaysToDayKey(dayKey: DayKey, days: number): DayKey {
  const [y, m, d] = dayKey.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

export function formatTime(instant: Date, timeZone: string): string {
  return formatInTimeZone(instant, timeZone, 'HH:mm');
}
