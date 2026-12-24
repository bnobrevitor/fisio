import { cn } from '@/lib/utils';
import { addDaysISO, fmtDayISO } from '@/lib/time';

/** Fita dos últimos `days` dias: cada dia marcado como feito ganha um segmento de fita. */
export function DoneDays({ done, today, days }: { done: Set<string>; today: string; days: number }) {
  const list = Array.from({ length: days }, (_, i) => addDaysISO(today, i - days + 1));
  const n = list.filter((d) => done.has(d)).length;
  return (
    <div className="space-y-2">
      <p className="text-sm">
        <span className="figure font-bold">{n}</span> de <span className="figure">{days}</span> dias feitos
        <span className="text-muted-foreground"> · últimos {days} dias</span>
      </p>
      <ol className={cn('grid gap-1', days <= 7 ? 'grid-cols-7' : 'grid-cols-7 sm:grid-cols-[repeat(14,minmax(0,1fr))]')} aria-label="Dias feitos">
        {list.map((d) => (
          <li key={d} className="space-y-1 text-center">
            <span
              className={cn('block h-3 rounded-full', done.has(d) ? 'bg-tape' : 'bg-foreground/[0.08]', d === today && 'outline outline-1 outline-offset-1 outline-foreground/30')}
              title={`${fmtDayISO(d, 'dd/MM')}: ${done.has(d) ? 'feito' : 'não marcado'}`}
            />
            {days <= 7 && <span className="block text-[11px] text-muted-foreground" aria-hidden>{fmtDayISO(d, 'EEEEE')}</span>}
            <span className="sr-only">
              {fmtDayISO(d, 'dd/MM')} {done.has(d) ? 'feito' : 'não marcado'}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
