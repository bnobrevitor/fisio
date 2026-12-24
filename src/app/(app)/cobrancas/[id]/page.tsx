import { Printer } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { payCharge, unpayCharge, updateCharge } from '@/app/actions';
import { chargeDescription, chargeInclude, ChargeStatus } from '@/components/charges';
import { ActionForm, Field, SelectField, Submit } from '@/components/form';
import { Button } from '@/components/ui/button';
import { db } from '@/lib/db';
import { formatMoney } from '@/lib/domain';
import { methodLabel } from '@/lib/labels';
import { dateOnlyToISO, fmtDateOnly, todayISO } from '@/lib/time';

export const metadata = { title: 'Cobrança' };

export default async function Cobranca({ params }: { params: { id: string } }) {
  const c = await db.charge.findUnique({ where: { id: params.id }, include: chargeInclude });
  if (!c) notFound();

  return (
    <div className="space-y-6">
      <header>
        <Link href={`/pacientes/${c.patient.id}`} className="text-sm text-primary">
          ← {c.patient.name}
        </Link>
        <h1 className="mt-1 text-2xl font-bold">{formatMoney(c.amountCents)}</h1>
        <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          {chargeDescription(c)} · vence {fmtDateOnly(c.dueDate)} <ChargeStatus c={c} />
        </p>
      </header>

      {c.paidAt ? (
        <section className="space-y-3 rounded-2xl border bg-card p-4">
          <p>
            Pago em <strong>{fmtDateOnly(c.paidAt)}</strong> via{' '}
            <strong>{c.paymentMethod ? methodLabel[c.paymentMethod] : '—'}</strong>.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button asChild>
              <Link href={`/recibo/${c.id}`}>
                <Printer /> Recibo
              </Link>
            </Button>
            <form action={unpayCharge.bind(null, c.id)}>
              <Button variant="ghost" type="submit">
                Estornar pagamento
              </Button>
            </form>
          </div>
        </section>
      ) : (
        <>
          <section className="space-y-2">
            <h2 className="font-semibold">Registrar pagamento</h2>
            <ActionForm action={payCharge.bind(null, c.id)} className="rounded-2xl border bg-card p-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Data do pagamento" name="paidAt" type="date" defaultValue={todayISO()} required />
                <SelectField label="Forma" name="method" defaultValue="PIX">
                  {Object.entries(methodLabel).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </SelectField>
              </div>
              <Submit>Marcar como paga</Submit>
            </ActionForm>
          </section>

          <section className="space-y-2">
            <h2 className="font-semibold">Editar cobrança</h2>
            <ActionForm action={updateCharge.bind(null, c.id)} className="rounded-2xl border bg-card p-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Valor (R$)"
                  name="amount"
                  inputMode="decimal"
                  defaultValue={(c.amountCents / 100).toFixed(2).replace('.', ',')}
                  required
                />
                <Field label="Vencimento" name="dueDate" type="date" defaultValue={dateOnlyToISO(c.dueDate)} required />
              </div>
              <Submit variant="outline">Salvar</Submit>
            </ActionForm>
          </section>
        </>
      )}
    </div>
  );
}
