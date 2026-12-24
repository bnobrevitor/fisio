import type { DocumentKind } from '@prisma/client';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { saveDocument } from '@/app/actions';
import { ActionForm, Field, SelectField, Submit } from '@/components/form';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { db } from '@/lib/db';
import { DOC_LABEL, draftDocument } from '@/lib/documents';
import { getSettings } from '@/lib/queries';
import { dateOnly, fmtLocal, todayISO } from '@/lib/time';

export const metadata = { title: 'Novo documento' };

const KINDS = Object.keys(DOC_LABEL) as DocumentKind[];

export default async function NovoDocumento({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { tipo?: string; sessao?: string };
}) {
  const [patient, settings] = await Promise.all([
    db.patient.findUnique({
      where: { id: params.id },
      include: {
        assessments: { orderBy: { date: 'desc' }, take: 1 },
        sessions: { orderBy: { startsAt: 'desc' }, include: { evolution: { select: { procedures: true } } } },
        scaleResults: { orderBy: { date: 'asc' } },
      },
    }),
    getSettings(),
  ]);
  if (!patient) notFound();
  const kind = KINDS.find((k) => k === searchParams.tipo);

  if (!kind)
    return (
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold">Novo documento</h1>
          <p className="text-sm text-muted-foreground">{patient.name}</p>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2">
          {KINDS.map((k) => (
            <li key={k}>
              <Link href={`/pacientes/${patient.id}/documento?tipo=${k}`} className="block rounded-2xl border bg-card p-4 font-medium transition-colors duration-150 hover:border-foreground/25">
                {DOC_LABEL[k]}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    );

  const attended = patient.sessions.filter((s) => s.status === 'DONE');
  const session = attended.find((s) => s.id === searchParams.sessao) ?? attended[0] ?? null;
  const draft = draftDocument(kind, {
    patient,
    therapist: { name: settings.therapistName, crefito: settings.crefito },
    clinicName: settings.clinicName,
    today: dateOnly(todayISO()),
    session,
    assessment: patient.assessments[0] ?? null,
    sessions: patient.sessions.map((s) => ({ startsAt: s.startsAt, status: s.status, procedures: s.evolution?.procedures })),
    scales: patient.scaleResults,
  });

  return (
    <div className="space-y-4">
      <div>
        <Link href={`/pacientes/${patient.id}/documento`} className="text-sm text-primary">
          ← Outros documentos
        </Link>
        <h1 className="mt-1 text-2xl font-bold">{DOC_LABEL[kind]}</h1>
        <p className="text-sm text-muted-foreground">{patient.name} · revise o texto antes de emitir</p>
      </div>

      {kind === 'ATTENDANCE' && attended.length > 1 && (
        <form className="flex flex-wrap items-end gap-2 rounded-2xl border bg-card p-4">
          <input type="hidden" name="tipo" value={kind} />
          <SelectField label="Sessão" name="sessao" defaultValue={session?.id} className="min-w-60">
            {attended.slice(0, 60).map((s) => (
              <option key={s.id} value={s.id}>
                {fmtLocal(s.startsAt, "dd/MM/yyyy 'às' HH:mm")}
              </option>
            ))}
          </SelectField>
          <button type="submit" className="h-10 rounded-md border px-3 text-sm">
            Usar esta sessão
          </button>
        </form>
      )}

      <ActionForm key={session?.id ?? 'none'} action={saveDocument.bind(null, patient.id)} className="rounded-2xl border bg-card p-4">
        <input type="hidden" name="kind" value={kind} />
        <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
          <Field label="Título" name="title" defaultValue={draft.title} required />
          <Field label="Data de emissão" name="issuedAt" type="date" defaultValue={todayISO()} required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="body">Texto</Label>
          <Textarea id="body" name="body" rows={kind === 'REPORT' ? 16 : 8} defaultValue={draft.body} required />
        </div>
        <Submit>Emitir documento</Submit>
      </ActionForm>
    </div>
  );
}
