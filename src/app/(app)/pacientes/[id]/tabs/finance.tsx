import { ChargeList } from '@/components/charges';
import { Badge } from '@/components/ui/badge';
import { formatMoney, packageUsage } from '@/lib/domain';
import { dateOnly, fmtDateOnly, todayISO } from '@/lib/time';

import type { PatientFull } from '../data';
import { Card } from './summary';

export function FinanceTab({ p }: { p: PatientFull }) {
  const today = dateOnly(todayISO());
  const open = p.charges.filter((c) => !c.paidAt);
  const paid = p.charges.filter((c) => c.paidAt).reverse();
  const sum = (l: { amountCents: number }[]) => l.reduce((a, c) => a + c.amountCents, 0);
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border bg-card p-4">
          <p className="text-sm text-muted-foreground">Total pago</p>
          <p className="text-xl font-semibold">{formatMoney(sum(paid))}</p>
        </div>
        <div className="rounded-2xl border bg-card p-4">
          <p className="text-sm text-muted-foreground">Em aberto</p>
          <p className="text-xl font-semibold">{formatMoney(sum(open))}</p>
        </div>
        <div className="rounded-2xl border bg-card p-4">
          <p className="text-sm text-muted-foreground">Em atraso</p>
          <p className="text-xl font-semibold text-destructive">{formatMoney(sum(open.filter((c) => c.dueDate < today)))}</p>
        </div>
      </div>
      {p.packages.length > 0 && (
        <Card title="Pacotes">
          <ul className="divide-y text-sm">
            {p.packages.map((pk) => {
              const u = packageUsage(pk.totalSessions, pk.sessions);
              return (
                <li key={pk.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span>
                    {pk.totalSessions} sessões · {formatMoney(pk.priceCents)} · {fmtDateOnly(pk.purchasedAt)}
                  </span>
                  <span className="flex items-center gap-2 text-muted-foreground">
                    {u.used} feitas · {u.scheduled} agendadas · {u.remaining} restantes
                    {pk.expiresAt && pk.expiresAt < today && u.remaining > 0 && <Badge variant="warning">Vencido</Badge>}
                  </span>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
      <Card title="Em aberto">
        <ChargeList charges={open} />
      </Card>
      <Card title="Pagamentos">
        <ChargeList charges={paid} />
      </Card>
    </div>
  );
}
