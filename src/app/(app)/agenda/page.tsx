import { ChevronLeft, ChevronRight, MessageCircle } from 'lucide-react';
import Link from 'next/link';

import { pendingCls, tapeTone } from '@/components/tape';
import { TimeGrid } from '@/components/time-grid';
import { Button } from '@/components/ui/button';
import { getAgenda, getSettings } from '@/lib/queries';
import { addDaysISO, fmtLocal, mondayOf, todayISO } from '@/lib/time';
import { cn } from '@/lib/utils';

export const metadata = { title: 'Agenda' };

export default async function Agenda({ searchParams }: { searchParams: { d?: string; v?: string } }) {
  const today = todayISO();
  const ref = /^\d{4}-\d{2}-\d{2}$/.test(searchParams.d ?? '') ? searchParams.d! : today;
  const week = searchParams.v === 'semana';
  const start = week ? mondayOf(ref) : ref;
  const days = week ? Array.from({ length: 6 }, (_, i) => addDaysISO(start, i)) : [ref];
  const [sessions, settings] = await Promise.all([getAgenda(start, week ? 7 : 1), getSettings()]);

  // Amplia a grade se houver sessão fora do expediente configurado.
  const hoursUsed = sessions.map((s) => Number(fmtLocal(s.startsAt, 'H')));
  const startHour = Math.min(settings.dayStartHour, ...hoursUsed);
  const endHour = Math.max(settings.dayEndHour, ...hoursUsed.map((h) => h + 1));
  const step = week ? 7 : 1;
  const q = (d: string) => `/agenda?d=${d}${week ? '&v=semana' : ''}`;

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Agenda</h1>
        <div className="flex flex-wrap items-center gap-1">
          <div className="mr-2 flex rounded-lg bg-muted p-1">
            {[
              [`/agenda?d=${ref}`, 'Dia', !week],
              [`/agenda?d=${ref}&v=semana`, 'Semana', week],
            ].map(([href, label, on]) => (
              <Link
                key={label as string}
                href={href as string}
                aria-current={on ? 'page' : undefined}
                className={cn(
                  'flex h-9 items-center rounded-md px-3 text-sm text-muted-foreground transition-colors duration-150 hover:text-foreground',
                  on && 'bg-card text-foreground shadow-1',
                )}
              >
                {label}
              </Link>
            ))}
          </div>
          <Button asChild variant="outline" size="icon" aria-label="Anterior">
            <Link href={q(addDaysISO(ref, -step))}>
              <ChevronLeft />
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={q(today)}>Hoje</Link>
          </Button>
          <Button asChild variant="outline" size="icon" aria-label="Próximo">
            <Link href={q(addDaysISO(ref, step))}>
              <ChevronRight />
            </Link>
          </Button>
          <Button asChild variant="ghost">
            <Link href={`/lembretes?d=${addDaysISO(today, 1)}`}>
              <MessageCircle /> Lembretes
            </Link>
          </Button>
        </div>
      </header>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-muted-foreground">
        {(
          [
            ['package', 'Pacote'],
            ['single', 'Avulsa'],
            ['highlight', '65 anos ou mais'],
            ['done', 'Realizada'],
            ['absent', 'Falta'],
          ] as const
        ).map(([tone, label]) => (
          <span key={tone} className="flex items-center gap-1.5">
            <span className={cn('h-2.5 w-6 rounded-full', tapeTone[tone])} aria-hidden />
            {label}
          </span>
        ))}
        <span className="flex items-center gap-1.5">
          <span className={cn('h-2.5 w-6 rounded-full text-primary-muted-foreground', tapeTone.package, pendingCls)} aria-hidden />
          Pedido online
        </span>
        <span className="text-subtle">Toque num horário vazio para agendar</span>
      </div>
      <TimeGrid days={days} sessions={sessions} startHour={startHour} endHour={endHour} today={today} />
    </div>
  );
}
