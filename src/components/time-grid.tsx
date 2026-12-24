import { Check } from 'lucide-react';
import Link from 'next/link';

import { isPendingRequest, pendingCls, tapeTone, toneFor } from '@/components/tape';
import { layoutOverlaps } from '@/lib/agenda-layout';
import { ageFrom } from '@/lib/labels';
import type { AgendaItem } from '@/lib/queries';
import { fmtDayISO, fmtLocal, fmtTime } from '@/lib/time';
import { cn } from '@/lib/utils';

const HOUR_PX = 64;

/** Grade de horários com colunas por dia. Toque num horário vazio para agendar. */
export function TimeGrid({
  days,
  sessions,
  startHour,
  endHour,
  today,
}: {
  days: string[];
  sessions: AgendaItem[];
  startHour: number;
  endHour: number;
  today: string;
}) {
  const hours = Array.from({ length: endHour - startHour }, (_, i) => startHour + i);
  const height = hours.length * HOUR_PX;
  const minutes = (d: Date) => {
    const [h, m] = fmtLocal(d, 'HH:mm').split(':').map(Number);
    return h * 60 + m;
  };
  const nowTop = ((minutes(new Date()) - startHour * 60) / 60) * HOUR_PX;

  return (
    <div className="overflow-x-auto rounded-2xl border bg-card">
      <div className="grid" style={{ gridTemplateColumns: `3rem repeat(${days.length}, minmax(${days.length > 1 ? '5rem' : '0'}, 1fr))` }}>
        <div className="sticky top-0 z-10 border-b bg-card" />
        {days.map((d) => (
          <Link
            key={d}
            href={`/agenda?d=${d}`}
            className={cn(
              'sticky top-0 z-10 flex min-h-11 items-center justify-center border-b border-l bg-card px-2 text-center text-sm text-muted-foreground first-letter:uppercase transition-colors hover:text-foreground',
              d === today && 'font-bold text-foreground',
            )}
          >
            {fmtDayISO(d, days.length > 1 ? 'EEE d' : "EEEE, d 'de' MMMM")}
          </Link>
        ))}

        <div className="relative" style={{ height }}>
          {hours.map((h, i) => (
            <span key={h} className="figure absolute right-2 -translate-y-2 text-xs text-subtle" style={{ top: i * HOUR_PX }}>
              {String(h).padStart(2, '0')}
            </span>
          ))}
        </div>

        {days.map((d) => {
          const daySessions = sessions.filter((s) => fmtLocal(s.startsAt, 'yyyy-MM-dd') === d);
          const placed = layoutOverlaps(
            daySessions.map((s) => {
              const start = minutes(s.startsAt);
              return { id: s.id, start, end: start + s.durationMinutes };
            }),
          );
          const byId = new Map(daySessions.map((s) => [s.id, s]));
          return (
            <div key={d} className="relative border-l" style={{ height }}>
              {/* Faixas de 30 min clicáveis para agendar */}
              {hours.flatMap((h) =>
                ['00', '30'].map((m) => (
                  <Link
                    key={`${h}${m}`}
                    href={`/agenda/novo?d=${d}&t=${String(h).padStart(2, '0')}:${m}`}
                    aria-label={`Agendar ${fmtDayISO(d, 'dd/MM')} às ${h}:${m}`}
                    className={cn(
                      'absolute inset-x-0 block transition-colors duration-150 hover:bg-tape/[0.06] focus-visible:bg-tape/10 focus-visible:ring-inset',
                      m === '00' && 'border-t',
                    )}
                    style={{ top: (h - startHour + (m === '30' ? 0.5 : 0)) * HOUR_PX, height: HOUR_PX / 2 }}
                  />
                )),
              )}
              {d === today && nowTop >= 0 && nowTop <= height && (
                <div className="pointer-events-none absolute inset-x-0 z-[5] h-0.5 bg-tape-2" style={{ top: nowTop }} aria-hidden>
                  <span className="absolute -left-1 -top-[3px] size-2 rounded-full bg-tape-2" />
                </div>
              )}
              {placed.map((p) => {
                const s = byId.get(p.id)!;
                const top = ((p.start - startHour * 60) / 60) * HOUR_PX;
                const h = Math.max(24, (s.durationMinutes / 60) * HOUR_PX - 3);
                const narrow = p.cols > 1 && days.length > 1;
                if (top + h < 0 || top > height) return null;
                return (
                  <Link
                    key={s.id}
                    href={`/sessoes/${s.id}`}
                    title={`${fmtTime(s.startsAt)} ${s.patient.name}`}
                    className={cn(
                      'absolute z-[6] overflow-hidden rounded-[14px] px-2.5 py-1.5 text-[13px] leading-tight transition-[filter] duration-150 hover:z-10 hover:brightness-[0.96]',
                      tapeTone[toneFor(s.status, Boolean(s.packageNumber), ageFrom(s.patient.birthDate))],
                      isPendingRequest(s) && pendingCls,
                    )}
                    style={{
                      top: Math.max(0, top) + 1,
                      height: h,
                      left: `calc(${(p.col / p.cols) * 100}% + 3px)`,
                      width: `calc(${100 / p.cols}% - 6px)`,
                    }}
                  >
                    {/* Coluna estreita (semana com sobreposição): só o primeiro nome cabe. */}
                    {narrow ? (
                      <span className="block truncate font-bold">{s.patient.name.split(' ')[0]}</span>
                    ) : (
                    <>
                    <span className="flex items-center gap-1">
                      <span className="figure">{fmtTime(s.startsAt)}</span>
                      {s.confirmedAt && s.status === 'SCHEDULED' && <Check className="size-3.5 stroke-[2]" aria-label="Confirmada" />}
                    </span>
                    <span className="block truncate font-bold">{s.patient.name}</span>
                    {h > 48 && (
                      <span className="block truncate opacity-80">
                        {isPendingRequest(s) ? 'Pedido online' : s.packageNumber ? `Sessão ${s.packageNumber} de ${s.packageTotal}` : 'Avulsa'}
                      </span>
                    )}
                    </>
                    )}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
