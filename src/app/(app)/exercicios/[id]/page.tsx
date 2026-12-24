import { Copy, MessageCircle } from 'lucide-react';
import { headers } from 'next/headers';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { revokeHomeProgram } from '@/app/actions';
import { DoneDays } from '@/components/done-days';
import { PrintButton } from '@/components/print-button';
import { ProgramSheet } from '@/components/program-sheet';
import { Button } from '@/components/ui/button';
import { db } from '@/lib/db';
import { getSettings } from '@/lib/queries';
import { addDaysISO, dateOnly, dateOnlyToISO, fmtDateOnly, todayISO } from '@/lib/time';
import { waLink } from '@/lib/whatsapp';

export const metadata = { title: 'Programa de exercícios' };

export default async function Programa({ params }: { params: { id: string } }) {
  const today = todayISO();
  const [p, s] = await Promise.all([
    db.homeProgram.findUnique({
      where: { id: params.id },
      include: {
        patient: { select: { id: true, name: true, phone: true } },
        checkins: { orderBy: { day: 'desc' }, select: { day: true } },
      },
    }),
    getSettings(),
  ]);
  if (!p) notFound();
  const h = headers();
  const origin = `${h.get('x-forwarded-proto') ?? 'http'}://${h.get('host')}`;
  const link = `${origin}/p/${p.token}`;
  const first = p.patient.name.split(' ')[0];
  const done = new Set(p.checkins.map((c) => dateOnlyToISO(c.day)));
  const since = addDaysISO(today, -27);
  const wa = !p.revokedAt && waLink(p.patient.phone, `Olá, ${first}! Aqui estão seus exercícios para casa: ${link}`);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 print:hidden">
        <Link href={`/pacientes/${p.patient.id}?aba=exercicios`} className="text-sm text-primary">
          ← {p.patient.name}
        </Link>
        <span className="flex-1" />
        {wa && (
          <Button asChild variant="outline">
            <a href={wa} target="_blank" rel="noopener noreferrer">
              <MessageCircle /> Enviar no WhatsApp
            </a>
          </Button>
        )}
        <Button asChild variant="outline">
          <Link href={`/pacientes/${p.patient.id}/exercicios?base=${p.id}`}>
            <Copy /> Progredir (copiar e ajustar)
          </Link>
        </Button>
        <PrintButton />
      </div>
      <div className="rounded-xl border bg-muted/50 p-3 text-sm print:hidden">
        {p.revokedAt ? (
          <p className="text-muted-foreground">Link do paciente desativado.</p>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-muted-foreground">Link do paciente (sem login):</span>
            <code className="break-all rounded bg-card px-2 py-1">{link}</code>
            <form action={revokeHomeProgram.bind(null, p.id)}>
              <button type="submit" className="text-destructive underline">
                Desativar link
              </button>
            </form>
          </div>
        )}
      </div>
      <section className="space-y-3 rounded-2xl border bg-card p-4 print:hidden" aria-labelledby="adesao">
        <h2 id="adesao" className="font-bold">
          Adesão em casa
        </h2>
        {p.checkins.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {first} ainda não marcou nenhum dia. No link, há um botão “Fiz hoje” depois dos exercícios.
          </p>
        ) : (
          <>
            <DoneDays done={done} today={today} days={28} />
            <p className="text-sm text-muted-foreground">
              Último dia marcado: <span className="figure">{fmtDateOnly(p.checkins[0].day, 'dd/MM')}</span>
              {p.checkins.some((c) => dateOnlyToISO(c.day) < since) && (
                <>
                  {' · '}
                  <span className="figure">{p.checkins.length}</span> dias desde o início
                </>
              )}
            </p>
          </>
        )}
      </section>
      <ProgramSheet title={p.title} notes={p.notes} items={p.items} patientFirstName={first} therapist={s.therapistName} />
    </div>
  );
}
