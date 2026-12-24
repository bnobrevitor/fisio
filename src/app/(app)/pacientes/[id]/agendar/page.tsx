import { notFound } from 'next/navigation';

import { scheduleSessions } from '@/app/actions';
import { ActionForm, Field, SelectField, Submit } from '@/components/form';
import { db } from '@/lib/db';
import { packageUsage } from '@/lib/domain';
import { weekdayShort } from '@/lib/labels';
import { getSettings } from '@/lib/queries';
import { fmtDateOnly, todayISO } from '@/lib/time';

export const metadata = { title: 'Agendar' };

export default async function Agendar({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { pacote?: string };
}) {
  const [patient, settings] = await Promise.all([
    db.patient.findUnique({
      where: { id: params.id },
      select: {
        id: true,
        name: true,
        packages: {
          orderBy: { purchasedAt: 'desc' },
          include: { sessions: { select: { status: true, noShowCharged: true } } },
        },
      },
    }),
    getSettings(),
  ]);
  if (!patient) notFound();

  const packages = patient.packages
    .map((p) => ({ ...p, usage: packageUsage(p.totalSessions, p.sessions) }))
    .filter((p) => p.usage.unbooked > 0);
  const selected = packages.find((p) => p.id === searchParams.pacote) ?? packages[0];
  const price = (settings.defaultPriceCents / 100).toFixed(2).replace('.', ',');

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Agendar sessões</h1>
        <p className="text-sm text-muted-foreground">{patient.name}</p>
      </div>
      <ActionForm action={scheduleSessions.bind(null, patient.id)} className="rounded-2xl border bg-card p-4">
        <SelectField label="Tipo" name="packageId" defaultValue={selected?.id ?? ''}>
          {packages.map((p) => (
            <option key={p.id} value={p.id}>
              Pacote de {p.totalSessions} ({fmtDateOnly(p.purchasedAt)}) · {p.usage.unbooked} sem agendar
            </option>
          ))}
          <option value="">Sessão avulsa</option>
        </SelectField>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Primeira data" name="startDate" type="date" defaultValue={todayISO()} required />
          <Field label="Horário" name="time" type="time" step={300} required />
          <Field
            label="Duração (min)"
            name="duration"
            type="number"
            min={5}
            defaultValue={settings.defaultDurationMinutes}
            required
          />
          <Field
            label="Preço da avulsa (R$)"
            name="price"
            inputMode="decimal"
            defaultValue={price}
            hint="Ignorado quando é pacote."
          />
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Repetir nos dias (opcional)</legend>
          <div className="flex flex-wrap gap-2">
            {weekdayShort.map((d, i) => (
              <label
                key={d}
                className="flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-sm transition-colors duration-150 hover:bg-muted has-[:checked]:border-transparent has-[:checked]:bg-primary-muted has-[:checked]:text-primary-muted-foreground has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring"
              >
                <input type="checkbox" name="weekdays" value={i} aria-label={d} className="accent-[hsl(var(--primary))]" />
                {d}
              </label>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">Sem dias marcados, agenda só a primeira data.</p>
        </fieldset>

        <Field
          label="Quantidade de sessões"
          name="count"
          type="number"
          min={1}
          defaultValue={selected?.usage.unbooked ?? 1}
          required
          hint="Usado quando há dias marcados. A partir da primeira data, até completar."
          className="max-w-xs"
        />
        <Submit>Agendar</Submit>
      </ActionForm>
    </div>
  );
}
