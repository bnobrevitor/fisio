import { Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';

import { deleteScale } from '@/app/actions';
import { LineChart } from '@/components/line-chart';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { compareScores, SCALES_BY_KEY } from '@/lib/clinical/scales';
import { fmtDateOnly } from '@/lib/time';

import type { PatientFull } from '../data';
import { Card } from './summary';

export function ScalesTab({ p }: { p: PatientFull }) {
  const byScale = new Map<string, typeof p.scaleResults>();
  for (const r of p.scaleResults) byScale.set(r.scale, [...(byScale.get(r.scale) ?? []), r]);

  return (
    <div className="space-y-4">
      <Button asChild>
        <Link href={`/pacientes/${p.id}/escalas/nova`}>
          <Plus /> Aplicar escala
        </Link>
      </Button>
      {byScale.size === 0 && <p className="text-sm text-muted-foreground">Nenhuma escala aplicada ainda.</p>}
      {[...byScale.entries()].map(([key, list]) => {
        const def = SCALES_BY_KEY[key];
        if (!def) return null;
        const cmp = list.length > 1 ? compareScores(def, list[0].score, list[list.length - 1].score) : null;
        return (
          <Card
            key={key}
            title={def.name}
            action={
              <Link href={`/pacientes/${p.id}/escalas/nova?escala=${key}`} className="text-sm text-primary">
                Reaplicar
              </Link>
            }
          >
            {cmp && (
              <p className="flex flex-wrap items-center gap-2 text-sm">
                Variação total: {cmp.delta > 0 ? '+' : ''}
                {cmp.delta}
                {cmp.better != null && <Badge variant={cmp.better ? 'success' : 'destructive'}>{cmp.better ? 'melhora' : 'piora'}</Badge>}
                {def.mcid != null &&
                  (cmp.relevant ? (
                    <Badge variant="primary">acima da MCID ({def.mcid})</Badge>
                  ) : (
                    <span className="text-xs text-muted-foreground">MCID {def.mcid} ainda não atingida</span>
                  ))}
              </p>
            )}
            <LineChart
              points={list.map((r) => ({ x: fmtDateOnly(r.date, 'dd/MM'), y: r.score }))}
              min={def.range[0]}
              max={def.range[1]}
              unit={def.unit}
              invert={!def.higherIsBetter}
              title={def.name}
            />
            <ul className="divide-y text-sm">
              {[...list].reverse().map((r) => (
                <li key={r.id} className="flex items-center gap-3 py-1.5">
                  <span className="w-24 text-muted-foreground">{fmtDateOnly(r.date)}</span>
                  <span className="font-medium tabular-nums">
                    {r.score}
                    {def.unit}
                  </span>
                  <span className="flex-1 text-muted-foreground">{def.interpret(r.score)}</span>
                  <form action={deleteScale.bind(null, r.id)}>
                    <button type="submit" aria-label="Excluir aplicação" className="p-1 text-muted-foreground hover:text-destructive">
                      <Trash2 className="size-4" />
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          </Card>
        );
      })}
    </div>
  );
}
