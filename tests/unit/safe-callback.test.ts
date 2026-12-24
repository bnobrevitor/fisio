import { describe, expect, it } from 'vitest';

import { safeCallback } from '@/lib/safe-callback';

const O = 'https://fisio.example';

describe('safeCallback', () => {
  it('mantém caminhos do próprio site', () => {
    expect(safeCallback('/pacientes/abc?x=1', O)).toBe('/pacientes/abc?x=1');
    expect(safeCallback(`${O}/agenda`, O)).toBe('/agenda');
    expect(safeCallback(null, O)).toBe('/');
  });
  it.each(['javascript:alert(1)', 'https://evil.example/', '//evil.example', '/\\evil.example', 'JaVaScRiPt:alert(1)'])(
    'recusa %s',
    (raw) => expect(safeCallback(raw, O)).toBe('/'),
  );
});
