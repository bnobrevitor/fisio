import Link from 'next/link';

import { Badge } from '@/components/ui/badge';
import { formatMoney } from '@/lib/domain';
import { fmtDateOnly, fmtLocal, todayISO, dateOnly } from '@/lib/time';

/** Include padrão para descrever uma cobrança. */
export const chargeInclude = {
  patient: { select: { id: true, name: true } },
  package: { select: { totalSessions: true, _count: { select: { charges: true } } } },
  session: { select: { startsAt: true, status: true } },
} as const;

type ChargeRow = {
  id: string;
  amountCents: number;
  dueDate: Date;
  paidAt: Date | null;
  installmentNumber: number | null;
  patient: { id: string; name: string };
  package: { totalSessions: number; _count: { charges: number } } | null;
  session: { startsAt: Date; status: string } | null;
};

export function chargeDescription(c: Omit<ChargeRow, 'patient'>): string {
  if (c.package)
    return `Pacote de ${c.package.totalSessions} sessões · parcela ${c.installmentNumber}/${c.package._count.charges}`;
  if (c.session)
    return `${c.session.status === 'NO_SHOW' ? 'Falta cobrada' : 'Sessão'} de ${fmtLocal(c.session.startsAt, 'dd/MM/yyyy')}`;
  return 'Cobrança';
}

export function ChargeStatus({ c }: { c: Pick<ChargeRow, 'paidAt' | 'dueDate'> }) {
  if (c.paidAt) return <Badge variant="success">Paga {fmtDateOnly(c.paidAt, 'dd/MM')}</Badge>;
  if (c.dueDate < dateOnly(todayISO())) return <Badge variant="destructive">Atrasada</Badge>;
  return <Badge variant="secondary">Em aberto</Badge>;
}

export function ChargeList({ charges, showPatient }: { charges: ChargeRow[]; showPatient?: boolean }) {
  if (!charges.length) return <p className="text-sm text-muted-foreground">Nenhuma cobrança.</p>;
  return (
    <ul className="divide-y rounded-2xl border bg-card">
      {charges.map((c) => (
        <li key={c.id}>
          <Link href={`/cobrancas/${c.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-muted">
            <div className="min-w-0 flex-1">
              {showPatient && <div className="font-medium">{c.patient.name}</div>}
              <div className="text-sm text-muted-foreground">{chargeDescription(c)}</div>
              <div className="text-xs text-muted-foreground">Vence {fmtDateOnly(c.dueDate)}</div>
            </div>
            <div className="text-right">
              <div className="font-medium tabular-nums">{formatMoney(c.amountCents)}</div>
              <ChargeStatus c={c} />
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
