import { describe, expect, it } from 'vitest';

import {
  consumes,
  isValidCpf,
  packageUsage,
  parseMoney,
  recurrence,
  splitInstallments,
} from '@/lib/domain';
import { dateOnly, fmtLocal } from '@/lib/time';

describe('splitInstallments', () => {
  it('3x de R$20 para R$60, mensais', () => {
    const p = splitInstallments(6000, 3, dateOnly('2026-12-16'));
    expect(p.map((x) => x.amountCents)).toEqual([2000, 2000, 2000]);
    expect(p.map((x) => x.dueDate.toISOString().slice(0, 10))).toEqual([
      '2026-12-16',
      '2027-01-16',
      '2027-02-16',
    ]);
  });

  it('centavos que sobram vão na primeira e a soma bate', () => {
    const p = splitInstallments(10000, 3, dateOnly('2026-01-31'));
    expect(p.map((x) => x.amountCents)).toEqual([3334, 3333, 3333]);
    expect(p[1].dueDate.toISOString().slice(0, 10)).toBe('2026-02-28');
  });

  it('rejeita parcelas inválidas', () => {
    expect(() => splitInstallments(100, 0, new Date())).toThrow();
  });
});

describe('consumo de pacote', () => {
  it('realizada consome; falta só se cobrada; cancelada nunca', () => {
    expect(consumes('DONE', false)).toBe(true);
    expect(consumes('NO_SHOW', false)).toBe(false);
    expect(consumes('NO_SHOW', true)).toBe(true);
    expect(consumes('CANCELLED', true)).toBe(false);
    expect(consumes('SCHEDULED', false)).toBe(false);
  });

  it('packageUsage', () => {
    const u = packageUsage(10, [
      { status: 'DONE', noShowCharged: false },
      { status: 'NO_SHOW', noShowCharged: true },
      { status: 'NO_SHOW', noShowCharged: false },
      { status: 'SCHEDULED', noShowCharged: false },
      { status: 'CANCELLED', noShowCharged: false },
    ]);
    expect(u).toEqual({ used: 2, scheduled: 1, remaining: 8, unbooked: 7 });
  });
});

describe('recurrence', () => {
  it('seg/qua às 10h até 4 sessões, no fuso de São Paulo', () => {
    // 2026-12-16 é quarta
    const r = recurrence('2026-12-16', [1, 3], '10:00', 4);
    expect(r.map((d) => fmtLocal(d, 'yyyy-MM-dd HH:mm EEEEEE'))).toEqual([
      '2026-12-16 10:00 qua',
      '2026-12-21 10:00 seg',
      '2026-12-23 10:00 qua',
      '2026-12-28 10:00 seg',
    ]);
    expect(r[0].toISOString()).toBe('2026-12-16T13:00:00.000Z');
  });
});

describe('parseMoney / CPF', () => {
  it('aceita formatos brasileiros', () => {
    expect(parseMoney('150')).toBe(15000);
    expect(parseMoney('150,50')).toBe(15050);
    expect(parseMoney('R$ 1.500,00')).toBe(150000);
    expect(() => parseMoney('abc')).toThrow();
  });

  it('valida CPF', () => {
    expect(isValidCpf('529.982.247-25')).toBe(true);
    expect(isValidCpf('529.982.247-24')).toBe(false);
    expect(isValidCpf('111.111.111-11')).toBe(false);
  });
});
