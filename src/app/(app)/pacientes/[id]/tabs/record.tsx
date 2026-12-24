import Link from 'next/link';

import { AssessmentView } from '@/components/assessment-view';
import { KIND_LABEL } from '@/lib/clinical/assessment';
import { SCALES_BY_KEY } from '@/lib/clinical/scales';
import { statusLabel } from '@/lib/labels';
import { fmtDateOnly, fmtLocal } from '@/lib/time';

import type { PatientFull } from '../data';

const asList = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

function Line({ k, v }: { k: string; v?: string | null }) {
  if (!v) return null;
  return (
    <p className="whitespace-pre-line">
      <span className="font-semibold">{k} </span>
      {v}
    </p>
  );
}

/** Prontuário cronológico: avaliações abrem capítulos; sessões, escalas e documentos entram na linha do tempo. */
export function RecordTab({ p }: { p: PatientFull }) {
  type Entry =
    | { kind: 'assessment'; at: Date; a: PatientFull['assessments'][number] }
    | { kind: 'session'; at: Date; s: PatientFull['sessions'][number] }
    | { kind: 'scale'; at: Date; r: PatientFull['scaleResults'][number] }
    | { kind: 'doc'; at: Date; d: PatientFull['documents'][number] };

  const entries: Entry[] = [
    ...p.assessments.map((a) => ({ kind: 'assessment' as const, at: a.date, a })),
    ...p.sessions
      .filter((s) => s.status === 'DONE' || s.status === 'NO_SHOW')
      .map((s) => ({ kind: 'session' as const, at: s.startsAt, s })),
    ...p.scaleResults.map((r) => ({ kind: 'scale' as const, at: r.date, r })),
    ...p.documents.map((d) => ({ kind: 'doc' as const, at: d.issuedAt, d })),
  ].sort((x, y) => y.at.getTime() - x.at.getTime());

  if (!entries.length)
    return (
      <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
        Prontuário vazio.{' '}
        <Link href={`/pacientes/${p.id}/avaliacao`} className="text-primary underline">
          Comece pela avaliação inicial
        </Link>
        .
      </p>
    );

  return (
    <ol className="space-y-3 border-l-2 pl-4">
      {entries.map((e) => {
        if (e.kind === 'assessment')
          return (
            <li key={`a${e.a.id}`} className="relative rounded-2xl border bg-card p-4 ring-1 ring-inset ring-tape/40">
              <span className="absolute -left-[1.45rem] top-5 size-3 rounded-full bg-tape" aria-hidden />
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-primary">
                  {KIND_LABEL[e.a.kind]} · {fmtDateOnly(e.a.date)}
                </p>
                <Link href={`/avaliacoes/${e.a.id}`} className="text-sm text-primary">
                  Abrir completa / imprimir
                </Link>
              </div>
              <AssessmentView a={e.a} compact />
            </li>
          );
        if (e.kind === 'session') {
          const ev = e.s.evolution;
          return (
            <li key={`s${e.s.id}`} className="relative">
              <span className="absolute -left-[1.4rem] top-4 size-2.5 rounded-full bg-border" aria-hidden />
              <Link href={`/sessoes/${e.s.id}`} className="block space-y-1 rounded-2xl border bg-card p-4 text-sm transition-colors duration-150 hover:border-foreground/25">
                <p className="text-xs text-muted-foreground">
                  Sessão · {fmtLocal(e.s.startsAt, "dd/MM/yyyy 'às' HH:mm")} · {statusLabel[e.s.status]}
                  {ev?.painLevel != null && ` · EVA ${ev.painLevel}/10`}
                </p>
                {ev ? (
                  <>
                    <Line k="S:" v={ev.subjective} />
                    <Line k="O:" v={ev.objective} />
                    {asList(ev.procedures).length > 0 && <Line k="Condutas:" v={asList(ev.procedures).join(', ')} />}
                    <Line k="Exercícios:" v={ev.exercises} />
                    <Line k="A:" v={ev.analysis} />
                    <Line k="P:" v={ev.plan} />
                  </>
                ) : (
                  e.s.status === 'DONE' && <p className="text-warning">Evolução não registrada</p>
                )}
              </Link>
            </li>
          );
        }
        if (e.kind === 'scale') {
          const def = SCALES_BY_KEY[e.r.scale];
          return (
            <li key={`r${e.r.id}`} className="relative">
              <span className="absolute -left-[1.4rem] top-3 size-2.5 rounded-full bg-accent" aria-hidden />
              <p className="rounded-lg bg-muted px-3 py-2 text-sm">
                {fmtDateOnly(e.r.date)} · <span className="font-medium">{def?.name ?? e.r.scale}</span>: {e.r.score}
                {def?.unit} {def && `— ${def.interpret(e.r.score)}`}
              </p>
            </li>
          );
        }
        return (
          <li key={`d${e.d.id}`} className="relative">
            <span className="absolute -left-[1.4rem] top-3 size-2.5 rounded-full bg-border" aria-hidden />
            <Link href={`/documentos/${e.d.id}`} className="block rounded-lg bg-muted px-3 py-2 text-sm hover:text-primary">
              {fmtDateOnly(e.d.issuedAt)} · Documento emitido: {e.d.title}
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
