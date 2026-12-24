import { describe, expect, it } from 'vitest';

import { isDue, soonText } from '@/lib/reminders';

const now = new Date('2026-12-18T12:00:00Z');
const at = (min: number) => new Date(now.getTime() + min * 60000);

describe('isDue', () => {
  it('envia quando a sessão começa entre 5 e 35 min', () => {
    expect(isDue(at(30), now)).toBe(true);
    expect(isDue(at(35), now)).toBe(true);
    expect(isDue(at(6), now)).toBe(true);
  });
  it('não envia cedo demais nem em cima da hora', () => {
    expect(isDue(at(36), now)).toBe(false);
    expect(isDue(at(5), now)).toBe(false);
    expect(isDue(at(-10), now)).toBe(false);
  });
});

describe('soonText', () => {
  it('leva primeiro nome, clínica e horário local', () => {
    expect(soonText('Ana', at(30), 'Clínica Movimento')).toBe(
      'Olá, Ana. Sua sessão de fisioterapia na Clínica Movimento começa hoje às 09:30. Até já',
    );
  });
});
