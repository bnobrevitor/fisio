import Link from 'next/link';
import { notFound } from 'next/navigation';

import { saveScale } from '@/app/actions';
import { ActionForm, Field, Submit } from '@/components/form';
import { db } from '@/lib/db';
import { SCALES, SCALES_BY_KEY, SCALES_FOR_TEMPLATE } from '@/lib/clinical/scales';
import { todayISO } from '@/lib/time';

export const metadata = { title: 'Aplicar escala' };

const selectCls =
  'h-10 w-full rounded-md border border-input bg-background px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-28';

export default async function NovaEscala({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { escala?: string };
}) {
  const patient = await db.patient.findUnique({
    where: { id: params.id },
    select: { id: true, name: true, assessments: { orderBy: { date: 'desc' }, take: 1, select: { template: true } } },
  });
  if (!patient) notFound();
  const def = searchParams.escala ? SCALES_BY_KEY[searchParams.escala] : undefined;

  if (!def) {
    const suggested = new Set(SCALES_FOR_TEMPLATE[patient.assessments[0]?.template ?? 'GENERAL']);
    const ordered = [...SCALES].sort((a, b) => Number(suggested.has(b.key)) - Number(suggested.has(a.key)));
    return (
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold">Aplicar escala</h1>
          <p className="text-sm text-muted-foreground">{patient.name}</p>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2">
          {ordered.map((s) => (
            <li key={s.key}>
              <Link
                href={`/pacientes/${patient.id}/escalas/nova?escala=${s.key}`}
                className="block h-full rounded-2xl border bg-card p-4 transition-colors duration-150 hover:border-foreground/25"
              >
                <span className="font-medium">{s.name}</span>
                {suggested.has(s.key) && (
                  <span className="ml-2 rounded-full bg-primary-muted px-2 py-0.5 text-xs text-primary-muted-foreground">
                    sugerida
                  </span>
                )}
                <p className="mt-1 text-sm text-muted-foreground">{s.description}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <Link href={`/pacientes/${patient.id}/escalas/nova`} className="text-sm text-primary">
          ← Outras escalas
        </Link>
        <h1 className="mt-1 text-2xl font-bold">{def.name}</h1>
        <p className="text-sm text-muted-foreground">
          {patient.name} · {def.description}
        </p>
      </div>
      <ActionForm action={saveScale.bind(null, patient.id, def.key)} className="rounded-2xl border bg-card p-4">
        <Field label="Data" name="date" type="date" defaultValue={todayISO()} required className="max-w-xs" />

        {def.kind === 'items' && (
          <ol className="divide-y">
            {def.items!.map((it, i) => (
              <li key={i} className="flex flex-col gap-2 py-2 sm:flex-row sm:items-center sm:justify-between">
                <label htmlFor={`item${i}`} className="text-sm">
                  {i + 1}. {it.label}
                </label>
                <select id={`item${i}`} name={`item${i}`} className={selectCls} defaultValue="">
                  <option value="">—</option>
                  {Array.from({ length: it.max - it.min + 1 }, (_, k) => it.min + k).map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </li>
            ))}
          </ol>
        )}

        {def.kind === 'single' && (
          <Field
            label={`Resultado${def.input!.unit ? ` (${def.input!.unit})` : ''}`}
            name="value"
            type="number"
            inputMode="decimal"
            min={def.input!.min}
            max={def.input!.max}
            step={def.input!.step ?? 1}
            required
            className="max-w-xs"
          />
        )}

        {def.kind === 'bilateral' && (
          <div className="grid max-w-md grid-cols-2 gap-4">
            <Field label={`Direito (${def.input!.unit})`} name="d" type="number" inputMode="decimal" step={def.input!.step ?? 1} />
            <Field label={`Esquerdo (${def.input!.unit})`} name="e" type="number" inputMode="decimal" step={def.input!.step ?? 1} />
          </div>
        )}

        {def.mcid != null && (
          <p className="text-xs text-muted-foreground">
            Mudança clinicamente importante (MCID) de referência: {def.mcid}
            {def.unit.trim().startsWith('/') ? ' pontos' : def.unit}. {def.higherIsBetter ? 'Maior é melhor.' : 'Menor é melhor.'}
          </p>
        )}
        <Submit>Calcular e salvar</Submit>
      </ActionForm>
    </div>
  );
}
