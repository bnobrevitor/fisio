import { ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import Link from 'next/link';

import { deleteExpense, saveExpense } from '@/app/actions';
import { BarChart } from '@/components/bar-chart';
import { chargeInclude, ChargeList } from '@/components/charges';
import { ActionForm, Field, SelectField, Submit } from '@/components/form';
import { Button } from '@/components/ui/button';
import { db } from '@/lib/db';
import { formatMoney } from '@/lib/domain';
import { methodLabel } from '@/lib/labels';
import { addDaysISO, dateOnly, fmtDateOnly, fmtDayISO, localToUtc, todayISO } from '@/lib/time';
import { cn } from '@/lib/utils';

export const metadata = { title: 'Financeiro' };

const EXPENSE_CATEGORIES = ['Aluguel', 'Equipamentos', 'Materiais', 'Impostos', 'Marketing', 'Cursos', 'Contas (água, luz, internet)', 'Pessoal', 'Outros'];

function monthStart(ym: string) {
  return `${ym}-01`;
}
function addMonths(ym: string, n: number) {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}

export default async function Financeiro({ searchParams }: { searchParams: { m?: string } }) {
  const today = todayISO();
  const ym = /^\d{4}-\d{2}$/.test(searchParams.m ?? '') ? searchParams.m! : today.slice(0, 7);
  const from = dateOnly(monthStart(ym));
  const to = dateOnly(monthStart(addMonths(ym, 1)));
  const sixAgo = dateOnly(monthStart(addMonths(ym, -5)));

  const [overdue, soon, paid, expenses, history, histExp, sessions, newPatients] = await Promise.all([
    db.charge.findMany({ where: { paidAt: null, dueDate: { lt: dateOnly(today) } }, orderBy: { dueDate: 'asc' }, include: chargeInclude }),
    db.charge.findMany({
      where: { paidAt: null, dueDate: { gte: dateOnly(today), lte: dateOnly(addDaysISO(today, 7)) } },
      orderBy: { dueDate: 'asc' },
      include: chargeInclude,
    }),
    db.charge.findMany({ where: { paidAt: { gte: from, lt: to } }, orderBy: { paidAt: 'desc' }, include: chargeInclude }),
    db.expense.findMany({ where: { date: { gte: from, lt: to } }, orderBy: { date: 'desc' } }),
    db.charge.findMany({ where: { paidAt: { gte: sixAgo, lt: to } }, select: { paidAt: true, amountCents: true } }),
    db.expense.findMany({ where: { date: { gte: sixAgo, lt: to } }, select: { date: true, amountCents: true } }),
    db.session.groupBy({
      by: ['status'],
      where: { startsAt: { gte: localToUtc(monthStart(ym)), lt: localToUtc(monthStart(addMonths(ym, 1))) } },
      _count: true,
    }),
    db.patient.count({ where: { createdAt: { gte: localToUtc(monthStart(ym)), lt: localToUtc(monthStart(addMonths(ym, 1))) } } }),
  ]);

  const sum = (l: { amountCents: number }[]) => l.reduce((a, c) => a + c.amountCents, 0);
  const income = sum(paid);
  const outgo = sum(expenses);
  const count = (s: string) => sessions.find((x) => x.status === s)?._count ?? 0;
  const done = count('DONE');
  const noShow = count('NO_SHOW');
  const cancelled = count('CANCELLED');

  const months = Array.from({ length: 6 }, (_, i) => addMonths(ym, i - 5));
  const chart = months.map((mm) => ({
    label: fmtDayISO(monthStart(mm), 'MMM'),
    values: [
      sum(history.filter((c) => c.paidAt!.toISOString().startsWith(mm))),
      sum(histExp.filter((e) => e.date.toISOString().startsWith(mm))),
    ],
  }));

  const byMethod = Object.entries(
    paid.reduce<Record<string, number>>((a, c) => ({ ...a, [c.paymentMethod ?? 'PIX']: (a[c.paymentMethod ?? 'PIX'] ?? 0) + c.amountCents }), {}),
  );
  const byCategory = Object.entries(expenses.reduce<Record<string, number>>((a, e) => ({ ...a, [e.category]: (a[e.category] ?? 0) + e.amountCents }), {})).sort(
    (a, b) => b[1] - a[1],
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">Financeiro</h1>
        <div className="flex items-center gap-1">
          <Button asChild variant="outline" size="icon" aria-label="Mês anterior">
            <Link href={`/financeiro?m=${addMonths(ym, -1)}`}>
              <ChevronLeft />
            </Link>
          </Button>
          <span className="w-36 text-center font-medium first-letter:uppercase">{fmtDayISO(monthStart(ym), 'MMMM yyyy')}</span>
          <Button asChild variant="outline" size="icon" aria-label="Próximo mês">
            <Link href={`/financeiro?m=${addMonths(ym, 1)}`}>
              <ChevronRight />
            </Link>
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ['Receitas', formatMoney(income), ''],
          ['Despesas', formatMoney(outgo), ''],
          ['Resultado', formatMoney(income - outgo), income - outgo < 0 ? 'text-destructive' : 'text-success'],
          ['Ticket médio por sessão', done ? formatMoney(Math.round(income / done)) : '—', ''],
        ].map(([l, v, c]) => (
          <div key={l} className="rounded-2xl border bg-card p-4">
            <p className="text-[13px] text-muted-foreground">{l}</p>
            <p className={cn('figure mt-1 text-[22px] font-medium', c)}>{v}</p>
          </div>
        ))}
      </div>

      <section className="space-y-3 rounded-2xl border bg-card p-4 md:p-6">
        <h2 className="text-[15px] font-bold">Últimos 6 meses</h2>
        <BarChart
          title="Receitas e despesas por mês"
          data={chart}
          series={[
            { name: 'Receitas', color: 'hsl(var(--tape))' },
            { name: 'Despesas', color: 'hsl(var(--foreground) / 0.2)' },
          ]}
        />
      </section>

      <section className="rounded-2xl border bg-card px-4 py-2">
        <dl className="grid grid-cols-2 md:grid-cols-4">
          {[
            ['Sessões realizadas', done],
            ['Faltas', noShow],
            ['Cancelamentos', cancelled],
            ['Novos pacientes', newPatients],
          ].map(([l, v]) => (
            <div key={l} className="flex items-baseline justify-between gap-2 py-2 md:block">
              <dt className="text-[13px] text-muted-foreground">{l}</dt>
              <dd className="figure text-lg">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="border-t py-2 text-[13px] text-muted-foreground">
          Taxa de faltas: {done + noShow ? `${Math.round((noShow / (done + noShow)) * 100)}%` : '—'}
          {byMethod.length > 0 && ` · Recebido por forma: ${byMethod.map(([k, v]) => `${methodLabel[k as keyof typeof methodLabel]} ${formatMoney(v)}`).join(', ')}`}
        </p>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-2">
          <h2 className="font-semibold">Em atraso ({formatMoney(sum(overdue))})</h2>
          <ChargeList charges={overdue} showPatient />
        </section>
        <section className="space-y-2">
          <h2 className="font-semibold">Vencendo em 7 dias ({formatMoney(sum(soon))})</h2>
          <ChargeList charges={soon} showPatient />
        </section>
      </div>

      <section className="space-y-2">
        <h2 className="font-semibold">Despesas do mês</h2>
        <ActionForm action={saveExpense} className="grid gap-3 rounded-2xl border bg-card p-4 sm:grid-cols-[auto_1fr_auto_auto_auto] sm:items-end sm:space-y-0">
          <Field label="Data" name="date" type="date" defaultValue={today.startsWith(ym) ? today : monthStart(ym)} required />
          <Field label="Descrição" name="description" required />
          <SelectField label="Categoria" name="category" defaultValue="Aluguel">
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </SelectField>
          <Field label="Valor (R$)" name="amount" inputMode="decimal" required className="sm:w-28" />
          <Submit>Lançar</Submit>
        </ActionForm>
        {byCategory.length > 0 && (
          <p className="text-sm text-muted-foreground">{byCategory.map(([k, v]) => `${k}: ${formatMoney(v)}`).join(' · ')}</p>
        )}
        {expenses.length > 0 && (
          <ul className="divide-y rounded-2xl border bg-card text-sm">
            {expenses.map((e) => (
              <li key={e.id} className="flex items-center gap-3 px-4 py-2">
                <span className="w-20 text-muted-foreground">{fmtDateOnly(e.date, 'dd/MM')}</span>
                <span className="flex-1">
                  {e.description} <span className="text-muted-foreground">· {e.category}</span>
                </span>
                <span className="tabular-nums">{formatMoney(e.amountCents)}</span>
                <form action={deleteExpense.bind(null, e.id)}>
                  <button type="submit" aria-label={`Excluir ${e.description}`} className="p-1 text-muted-foreground hover:text-destructive">
                    <Trash2 className="size-4" />
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-2">
        <h2 className="font-semibold">Recebidos no mês</h2>
        <ChargeList charges={paid} showPatient />
      </section>
    </div>
  );
}
