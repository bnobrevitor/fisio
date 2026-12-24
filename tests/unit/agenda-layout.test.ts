import { describe, expect, it } from 'vitest';

import { layoutOverlaps } from '@/lib/agenda-layout';

const byId = (l: ReturnType<typeof layoutOverlaps>) => Object.fromEntries(l.map((e) => [e.id, [e.col, e.cols]]));

describe('layoutOverlaps', () => {
  it('sem sobreposição: uma coluna cada', () => {
    expect(byId(layoutOverlaps([{ id: 'a', start: 480, end: 530 }, { id: 'b', start: 530, end: 580 }]))).toEqual({
      a: [0, 1],
      b: [0, 1],
    });
  });

  it('três no mesmo horário dividem em 3 colunas', () => {
    const r = byId(
      layoutOverlaps([
        { id: 'a', start: 480, end: 530 },
        { id: 'b', start: 480, end: 530 },
        { id: 'c', start: 500, end: 550 },
      ]),
    );
    expect(r).toEqual({ a: [0, 3], b: [1, 3], c: [2, 3] });
  });

  it('reaproveita coluna liberada dentro do grupo', () => {
    const r = byId(
      layoutOverlaps([
        { id: 'a', start: 480, end: 600 },
        { id: 'b', start: 480, end: 510 },
        { id: 'c', start: 520, end: 560 },
      ]),
    );
    expect(r).toEqual({ a: [0, 2], b: [1, 2], c: [1, 2] });
  });
});
