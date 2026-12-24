import { describe, expect, it } from 'vitest';

import { normalizeName } from '@/lib/booking';

describe('normalizeName', () => {
  it('ignora acento, caixa e espaços', () => {
    expect(normalizeName('  José  da SILVA ')).toBe(normalizeName('jose da silva'));
    expect(normalizeName('Ana Souza')).not.toBe(normalizeName('Ana Sousa'));
  });
});
