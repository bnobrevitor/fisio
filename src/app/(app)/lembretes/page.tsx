import { CheckCircle2, MessageCircle } from 'lucide-react';
import Link from 'next/link';

import { toggleConfirmed } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { getAgenda, getSettings } from '@/lib/queries';
import { addDaysISO, fmtDayISO, fmtTime, todayISO } from '@/lib/time';
import { reminderText, waLink } from '@/lib/whatsapp';

export const metadata = { title: 'Lembretes' };

export default async function Lembretes({ searchParams }: { searchParams: { d?: string } }) {
  const day = /^\d{4}-\d{2}-\d{2}$/.test(searchParams.d ?? '') ? searchParams.d! : addDaysISO(todayISO(), 1);
  const [all, settings] = await Promise.all([getAgenda(day, 1), getSettings()]);
  const sessions = all.filter((s) => s.status === 'SCHEDULED');
  const confirmed = sessions.filter((s) => s.confirmedAt).length;

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">Lembretes</h1>
          <p className="text-sm text-muted-foreground first-letter:uppercase">
            {fmtDayISO(day, "EEEE, d 'de' MMMM")} · {confirmed}/{sessions.length} confirmados
          </p>
        </div>
        <div className="flex gap-1">
          <Button asChild variant="outline" size="sm">
            <Link href={`/lembretes?d=${addDaysISO(day, -1)}`}>Dia anterior</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href={`/lembretes?d=${addDaysISO(day, 1)}`}>Próximo dia</Link>
          </Button>
        </div>
      </header>
      <p className="text-sm text-muted-foreground">
        Toque em “Enviar” para abrir o WhatsApp com a mensagem pronta. Quando o paciente responder, marque como confirmado.
      </p>
      {sessions.length === 0 ? (
        <p className="rounded-xl border border-dashed p-8 text-center text-muted-foreground">Nenhuma sessão agendada neste dia.</p>
      ) : (
        <ul className="divide-y rounded-2xl border bg-card">
          {sessions.map((s) => {
            const wa = waLink(s.patient.phone, reminderText(s.patient.name.split(' ')[0], s.startsAt, settings.clinicName));
            return (
              <li key={s.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <span className="w-12 font-semibold tabular-nums">{fmtTime(s.startsAt)}</span>
                <Link href={`/sessoes/${s.id}`} className="flex-1 font-medium hover:text-primary">
                  {s.patient.name}
                </Link>
                {wa ? (
                  <Button asChild size="sm" variant="outline">
                    <a href={wa} target="_blank" rel="noopener noreferrer">
                      <MessageCircle /> Enviar
                    </a>
                  </Button>
                ) : (
                  <span className="text-xs text-warning">Telefone inválido</span>
                )}
                <form action={toggleConfirmed.bind(null, s.id)}>
                  <Button size="sm" variant={s.confirmedAt ? 'default' : 'ghost'} type="submit" aria-pressed={Boolean(s.confirmedAt)}>
                    <CheckCircle2 /> {s.confirmedAt ? 'Confirmado' : 'Confirmar'}
                  </Button>
                </form>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
