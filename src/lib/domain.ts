// Regras de negócio puras (sem banco), cobertas por tests/unit/domain.test.ts.
import { addMonths } from 'date-fns';

import { addDaysISO, localToUtc, weekdayOf } from './time';

export type Status = 'SCHEDULED' | 'DONE' | 'NO_SHOW' | 'CANCELLED';

/** Divide o preço em n parcelas iguais (centavos que sobram vão na 1ª), vencendo mês a mês a partir da compra. */
export function splitInstallments(totalCents: number, n: number, purchasedAt: Date) {
  if (!Number.isInteger(n) || n < 1) throw new Error('Número de parcelas inválido');
  if (!Number.isInteger(totalCents) || totalCents < 0) throw new Error('Valor inválido');
  const base = Math.floor(totalCents / n);
  const rest = totalCents - base * n;
  return Array.from({ length: n }, (_, i) => ({
    installmentNumber: i + 1,
    amountCents: base + (i === 0 ? rest : 0),
    // addMonths trata fim de mês (31/01 + 1 mês = 28/02). Datas @db.Date são meia-noite UTC.
    dueDate: addMonthsUTC(purchasedAt, i),
  }));
}

function addMonthsUTC(d: Date, months: number): Date {
  const local = new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const r = addMonths(local, months);
  return new Date(Date.UTC(r.getFullYear(), r.getMonth(), r.getDate()));
}

/** A sessão conta como usada no pacote / gera cobrança na avulsa? */
export function consumes(status: Status, noShowCharged: boolean): boolean {
  return status === 'DONE' || (status === 'NO_SHOW' && noShowCharged);
}

export function packageUsage(
  totalSessions: number,
  sessions: { status: Status; noShowCharged: boolean }[],
) {
  const used = sessions.filter((s) => consumes(s.status, s.noShowCharged)).length;
  const scheduled = sessions.filter((s) => s.status === 'SCHEDULED').length;
  return { used, scheduled, remaining: totalSessions - used, unbooked: totalSessions - used - scheduled };
}

/**
 * Datas de sessões recorrentes: a partir de startISO (inclusive), nos dias da semana
 * dados (0 = domingo), no horário local `time`, até completar `count`.
 */
export function recurrence(startISO: string, weekdays: number[], time: string, count: number): Date[] {
  if (!weekdays.length || count < 1) return [];
  if (count > 200) throw new Error('Máximo de 200 sessões por vez');
  const out: Date[] = [];
  for (let d = startISO; out.length < count; d = addDaysISO(d, 1)) {
    if (weekdays.includes(weekdayOf(d))) out.push(localToUtc(d, time));
  }
  return out;
}

/** Converte "150,00" / "150" / "1.500,50" em centavos. */
export function parseMoney(input: string): number {
  const clean = input.trim().replace(/[R$\s]/g, '').replace(/\./g, '').replace(',', '.');
  const n = Number(clean);
  if (!clean || !Number.isFinite(n) || n < 0) throw new Error('Valor inválido');
  return Math.round(n * 100);
}

export function formatMoney(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

/** CPF: 11 dígitos com dígitos verificadores válidos. */
export function isValidCpf(input: string): boolean {
  const d = input.replace(/\D/g, '');
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const check = (len: number) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(d[i]) * (len + 1 - i);
    const r = (sum * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return check(9) === Number(d[9]) && check(10) === Number(d[10]);
}

export function formatCpf(input: string): string {
  const d = input.replace(/\D/g, '');
  return d.length === 11 ? `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}` : input;
}
