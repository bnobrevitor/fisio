import Link from 'next/link';

import { scheduleSessions } from '@/app/actions';
import { ActionForm, Field, SelectField, Submit } from '@/components/form';
import { db } from '@/lib/db';
import { weekdayShort } from '@/lib/labels';
import { getSettings } from '@/lib/queries';
import { fmtDayISO, todayISO } from '@/lib/time';

export const metadata = { title: 'Agendar' };

export default async function AgendarRapido({ searchParams }: { searchParams: { d?: string; t?: string } }) {
  const day = /^\d{4}-\d{2}-\d{2}$/.test(searchParams.d ?? '') ? searchParams.d! : todayISO();
  const time = /^\d{2}:\d{2}$/.test(searchParams.t ?? '') ? searchParams.t! : '08:00';
  const [patients, settings] = await Promise.all([
    db.patient.findMany({ where: { archivedAt: null }, orderBy: { name: 'asc' }, select: { id: true, name: true } }),
    getSettings(),
  ]);

  return (
    <div className="space-y-4">
      <div>
        <Link href={`/agenda?d=${day}`} className="text-sm text-primary">
          ← Agenda
        </Link>
        <h1 className="mt-1 text-2xl font-bold first-letter:uppercase">
          {fmtDayISO(day, "EEEE, d 'de' MMMM")} às {time}
        </h1>
      </div>
      {patients.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Cadastre um paciente primeiro em{' '}
          <Link href="/pacientes/novo" className="text-primary underline">
            Novo paciente
          </Link>
          .
        </p>
      ) : (
        <ActionForm action={scheduleSessions.bind(null, null)} className="rounded-2xl border bg-card p-4">
          <SelectField label="Paciente" name="patientId" required defaultValue="">
            <option value="" disabled>
              Escolha…
            </option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </SelectField>
          <input type="hidden" name="startDate" value={day} />
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Horário" name="time" type="time" defaultValue={time} required />
            <Field label="Duração (min)" name="duration" type="number" min={5} defaultValue={settings.defaultDurationMinutes} required />
            <Field
              label="Preço se avulsa (R$)"
              name="price"
              inputMode="decimal"
              defaultValue={(settings.defaultPriceCents / 100).toFixed(2).replace('.', ',')}
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="usePackage" value="1" defaultChecked className="size-4 accent-[hsl(var(--primary))]" />
            Descontar do pacote do paciente, se houver sessões livres
          </label>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Repetir (opcional)</legend>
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
          </fieldset>
          <Field label="Quantidade de sessões" name="count" type="number" min={1} defaultValue={1} required className="max-w-xs" />
          <Submit>Agendar</Submit>
        </ActionForm>
      )}
    </div>
  );
}
