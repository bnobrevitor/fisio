import { cn } from '@/lib/utils';

/**
 * Assinatura do app: faixas de ponta arredondada, como fita de kinesio.
 * Só aqui as cores da fita aparecem com força.
 */

/** Sessões de um pacote como segmentos de fita: feitas, a atual, agendadas e livres. */
export function PackageTape({
  total,
  used,
  scheduled = 0,
  current,
  className,
}: {
  total: number;
  used: number;
  scheduled?: number;
  /** Número (1-based) da sessão em foco, desenhada com contorno. */
  current?: number;
  className?: string;
}) {
  // shortcut: acima de 30 sessões os segmentos ficam finos demais; vira barra contínua.
  if (total > 30) {
    const pct = Math.min(100, (used / total) * 100);
    return (
      <div className={cn('h-2.5 overflow-hidden rounded-full bg-primary-muted', className)} aria-hidden>
        <div className="h-full rounded-full bg-tape" style={{ width: `${pct}%` }} />
      </div>
    );
  }
  return (
    <div className={cn('flex gap-1', className)} aria-hidden>
      {Array.from({ length: total }, (_, i) => {
        const n = i + 1;
        const state = n <= used ? 'used' : n <= used + scheduled ? 'scheduled' : 'free';
        return (
          <span
            key={n}
            className={cn(
              'h-2.5 flex-1 rounded-full',
              state === 'used' && 'bg-tape',
              state === 'scheduled' && 'bg-tape/35',
              state === 'free' && 'bg-foreground/[0.08]',
              n === current && 'outline outline-2 outline-offset-1 outline-foreground',
            )}
          />
        );
      })}
    </div>
  );
}

export type TapeTone = 'package' | 'single' | 'highlight' | 'done' | 'absent' | 'cancelled';

export const tapeTone: Record<TapeTone, string> = {
  package: 'bg-primary-muted text-primary-muted-foreground',
  single: 'bg-accent-muted text-accent-muted-foreground',
  highlight: 'bg-ink text-ink-foreground',
  done: 'bg-muted text-muted-foreground',
  absent: 'bg-destructive-muted text-destructive',
  cancelled: 'bg-transparent text-subtle line-through ring-1 ring-inset ring-border',
};

/** Fita preta: paciente de 65 anos ou mais (geriatria pede atenção extra na sessão). */
export const HIGHLIGHT_AGE = 65;

export function toneFor(status: string, isPackage: boolean, age?: number | null): TapeTone {
  if (status === 'DONE') return 'done';
  if (status === 'NO_SHOW') return 'absent';
  if (status === 'CANCELLED') return 'cancelled';
  if (age != null && age >= HIGHLIGHT_AGE) return 'highlight';
  return isPackage ? 'package' : 'single';
}

/** A marca do app: três faixas cruzadas, desenhadas em SVG. */
export function TapeMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn('size-6', className)} aria-hidden>
      <rect x="3" y="5" width="18" height="5" rx="2.5" fill="hsl(var(--tape))" />
      <rect x="3" y="14" width="12" height="5" rx="2.5" fill="hsl(var(--tape-2))" />
      <rect x="16" y="14" width="5" height="5" rx="2.5" fill="hsl(var(--ink))" />
    </svg>
  );
}

/** Pedido online ainda não aceito: mesma fita, com contorno tracejado. */
export const isPendingRequest = (s: { requestedAt: Date | null; approvedAt: Date | null; status: string }) =>
  Boolean(s.requestedAt && !s.approvedAt && s.status === 'SCHEDULED');
export const pendingCls = 'outline-dashed outline-[1.5px] -outline-offset-[3px] outline-current';
