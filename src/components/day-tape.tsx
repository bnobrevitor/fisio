import { Check } from 'lucide-react';
import Link from 'next/link';

import { isPendingRequest, pendingCls, tapeTone, toneFor } from '@/components/tape';
import { ageFrom, statusLabel } from '@/lib/labels';
import type { AgendaItem } from '@/lib/queries';
import { fmtTime } from '@/lib/time';
import { cn } from '@/lib/utils';

/** O dia como uma régua: hora na margem, cada atendimento uma faixa de fita, linha magenta no agora. */
export function DayTape({ sessions, now, showNow }: { sessions: AgendaItem[]; now: Date; showNow: boolean }) {
  const nowIndex = sessions.findIndex((s) => s.startsAt > now);
  const cut = nowIndex === -1 ? sessions.length : nowIndex;
  return (
    <ol className="relative">
      {sessions.map((s, i) => {
        const tone = toneFor(s.status, Boolean(s.packageNumber), ageFrom(s.patient.birthDate));
        return (
          <li key={s.id}>
            {showNow && i === cut && <NowLine now={now} />}
            <Link
              href={`/sessoes/${s.id}`}
              className="group grid grid-cols-[3.25rem_1fr] items-center gap-3 py-1 focus-visible:rounded-full"
            >
              <span className={cn('figure text-sm text-subtle', i < cut && 'opacity-70')}>{fmtTime(s.startsAt)}</span>
              <span
                className={cn(
                  'flex min-h-11 items-center justify-between gap-3 rounded-full px-4 transition-[filter] duration-150 group-hover:brightness-[0.97]',
                  tapeTone[tone],
                  isPendingRequest(s) && pendingCls,
                )}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span className="truncate">{s.patient.name}</span>
                  {s.confirmedAt && s.status === 'SCHEDULED' && (
                    <Check className="size-4 shrink-0 stroke-[2]" aria-label="Confirmada" />
                  )}
                </span>
                {isPendingRequest(s) ? (
                  <span className="shrink-0 text-[13px] opacity-80">pedido</span>
                ) : s.status === 'SCHEDULED' && s.packageNumber ? (
                  <span className="figure shrink-0 text-[13px] opacity-80">
                    {s.packageNumber}/{s.packageTotal}
                  </span>
                ) : (
                  <span className="shrink-0 text-[13px] opacity-80">{s.status !== 'SCHEDULED' ? statusLabel[s.status] : 'avulsa'}</span>
                )}
              </span>
            </Link>
          </li>
        );
      })}
      {showNow && cut === sessions.length && sessions.length > 0 && <NowLine now={now} />}
    </ol>
  );
}

function NowLine({ now }: { now: Date }) {
  return (
    <div className="grid grid-cols-[3.25rem_1fr] items-center gap-3 py-1" aria-label={`Agora, ${fmtTime(now)}`}>
      <span className="figure text-[13px] text-accent">{fmtTime(now)}</span>
      <span className="relative h-0.5 rounded-full bg-tape-2">
        <span className="absolute -left-1 -top-[3px] size-2 rounded-full bg-tape-2" />
      </span>
    </div>
  );
}
