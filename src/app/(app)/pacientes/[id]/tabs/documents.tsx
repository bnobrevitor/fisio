import { Plus } from 'lucide-react';
import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { DOC_LABEL } from '@/lib/documents';
import { fmtDateOnly } from '@/lib/time';

import type { PatientFull } from '../data';

export function DocumentsTab({ p }: { p: PatientFull }) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {(Object.keys(DOC_LABEL) as (keyof typeof DOC_LABEL)[]).map((k) => (
          <Button key={k} asChild variant="outline" size="sm">
            <Link href={`/pacientes/${p.id}/documento?tipo=${k}`}>
              <Plus /> {DOC_LABEL[k]}
            </Link>
          </Button>
        ))}
      </div>
      {p.documents.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum documento emitido.</p>
      ) : (
        <ul className="divide-y rounded-2xl border bg-card">
          {p.documents.map((d) => (
            <li key={d.id}>
              <Link href={`/documentos/${d.id}`} className="flex justify-between gap-2 px-4 py-3 text-sm hover:bg-muted">
                <span className="font-medium">{d.title}</span>
                <span className="text-muted-foreground">{fmtDateOnly(d.issuedAt)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
