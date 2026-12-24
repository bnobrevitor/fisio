import { describe, expect, it } from 'vitest';

import { compareScores, SCALES_BY_KEY, scoreScale } from '@/lib/clinical/scales';
import { romPercent } from '@/lib/clinical/catalog';

describe('escalas', () => {
  it('Oswestry: % do máximo, aceita até 2 seções em branco', () => {
    expect(scoreScale('odi', { items: [5, 5, 5, 5, 5, 5, 5, 5, 5, 5] })).toBe(100);
    expect(scoreScale('odi', { items: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2] })).toBe(40);
    // 9 respondidas, soma 18 → 18/45 = 40%
    expect(scoreScale('odi', { items: [2, 2, 2, 2, 2, 2, 2, null, 2, 2] })).toBe(40);
    expect(() => scoreScale('odi', { items: [1, 1, 1, null, null, null] })).toThrow(/pelo menos 8/);
  });

  it('QuickDASH: (média − 1) × 25', () => {
    expect(scoreScale('quickdash', { items: Array(11).fill(1) })).toBe(0);
    expect(scoreScale('quickdash', { items: Array(11).fill(5) })).toBe(100);
    expect(scoreScale('quickdash', { items: Array(11).fill(3) })).toBe(50);
  });

  it('LEFS: soma 0–80, exige todos os itens', () => {
    expect(scoreScale('lefs', { items: Array(20).fill(4) })).toBe(80);
    expect(() => scoreScale('lefs', { items: Array(19).fill(4) })).toThrow();
  });

  it('SPADI e item fora da faixa', () => {
    expect(scoreScale('spadi', { items: Array(13).fill(10) })).toBe(100);
    expect(() => scoreScale('spadi', { items: [11, ...Array(12).fill(0)] })).toThrow(/fora da faixa/);
  });

  it('valor único e bilateral', () => {
    expect(scoreScale('eva', { value: 7 })).toBe(7);
    expect(() => scoreScale('eva', { value: 11 })).toThrow();
    expect(scoreScale('grip', { d: 30, e: 25 })).toBe(27.5);
    expect(scoreScale('grip', { d: 30 })).toBe(30);
  });

  it('comparação respeita direção e MCID', () => {
    const odi = SCALES_BY_KEY.odi; // menor é melhor, MCID 10
    expect(compareScores(odi, 50, 36)).toEqual({ delta: -14, better: true, relevant: true });
    expect(compareScores(odi, 50, 45)).toEqual({ delta: -5, better: true, relevant: false });
    const lefs = SCALES_BY_KEY.lefs; // maior é melhor
    expect(compareScores(lefs, 40, 30).better).toBe(false);
  });

  it('% da ADM', () => {
    expect(romPercent(90, 180)).toBe(50);
    expect(romPercent(null, 180)).toBeNull();
    expect(romPercent(5, 0)).toBeNull();
  });
});
