import { Check } from 'lucide-react';
import { notFound } from 'next/navigation';

import { toggleDoneToday } from '@/app/p/actions';
import { DoneDays } from '@/components/done-days';
import { Submit } from '@/components/form';
import { ProgramSheet } from '@/components/program-sheet';
import { PushOptIn } from '@/components/push-optin';
import { db } from '@/lib/db';
import { getSettings } from '@/lib/queries';
import { addDaysISO, dateOnly, dateOnlyToISO, todayISO } from '@/lib/time';

// Página pública do paciente: acesso só pelo token aleatório. Mostra o primeiro nome, nunca CPF/diagnóstico.
export function generateMetadata({ params }: { params: { token: string } }) {
  return { title: 'Seus exercícios', robots: { index: false, follow: false }, manifest: `/p/${params.token}/manifest.webmanifest` };
}
export const dynamic = 'force-dynamic';

export default async function ProgramaPublico({ params }: { params: { token: string } }) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(params.token)) notFound();
  const today = todayISO();
  const [p, s] = await Promise.all([
    db.homeProgram.findUnique({
      where: { token: params.token },
      include: {
        patient: { select: { name: true } },
        checkins: { where: { day: { gte: dateOnly(addDaysISO(today, -6)) } }, select: { day: true } },
      },
    }),
    getSettings(),
  ]);
  if (!p || p.revokedAt) notFound();
  const done = new Set(p.checkins.map((c) => dateOnlyToISO(c.day)));
  const doneToday = done.has(today);

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-4 pb-12 md:p-8">
      <ProgramSheet
        title={p.title}
        notes={p.notes}
        items={p.items}
        patientFirstName={p.patient.name.split(' ')[0]}
        therapist={[s.therapistName, s.clinicName].filter(Boolean).join(' · ')}
      />
      <section className="space-y-4 rounded-2xl border bg-card p-4 print:hidden" aria-labelledby="fiz-hoje">
        <h2 id="fiz-hoje" className="font-bold">
          {doneToday ? 'Exercícios de hoje feitos' : 'Terminou os exercícios de hoje?'}
        </h2>
        <form action={toggleDoneToday.bind(null, params.token)}>
          {doneToday ? (
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              <span className="inline-flex items-center gap-2 font-bold">
                <Check className="size-[18px] text-tape" aria-hidden /> Marcado
              </span>
              <Submit variant="link" className="h-11 px-0 text-muted-foreground">
                Desmarcar
              </Submit>
            </p>
          ) : (
            <Submit size="lg" className="w-full sm:w-auto">
              <Check /> Fiz hoje
            </Submit>
          )}
        </form>
        <DoneDays done={done} today={today} days={7} />
      </section>
      <PushOptIn token={params.token} />
    </main>
  );
}
