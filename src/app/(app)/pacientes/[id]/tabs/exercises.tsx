import { Plus } from 'lucide-react';
import Link from 'next/link';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { readProgramItems } from '@/lib/clinical/exercises';
import { fmtLocal } from '@/lib/time';

import type { PatientFull } from '../data';

export function ExercisesTab({ p }: { p: PatientFull }) {
  return (
    <div className="space-y-4">
      <Button asChild>
        <Link href={`/pacientes/${p.id}/exercicios`}>
          <Plus /> Novo programa
        </Link>
      </Button>
      {p.homePrograms.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum programa de exercícios para casa.</p>
      ) : (
        <ul className="divide-y rounded-2xl border bg-card">
          {p.homePrograms.map((h, i) => (
            <li key={h.id}>
              <Link href={`/exercicios/${h.id}`} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm hover:bg-muted">
                <span className="font-medium">
                  {h.title} {i === 0 && !h.revokedAt && <Badge variant="success">atual</Badge>}
                </span>
                <span className="text-muted-foreground">
                  {readProgramItems(h.items).length} exercícios · {fmtLocal(h.createdAt, 'dd/MM/yyyy')}
                  {!h.revokedAt && (
                    <>
                      {' · '}feito <span className="figure">{h._count.checkins}</span> de <span className="figure">7</span> dias
                    </>
                  )}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
