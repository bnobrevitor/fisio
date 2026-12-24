import Link from 'next/link';
import { notFound } from 'next/navigation';

import { chargeDescription, chargeInclude } from '@/components/charges';
import { PrintButton } from '@/components/print-button';
import { db } from '@/lib/db';
import { formatCpf, formatMoney } from '@/lib/domain';
import { methodLabel } from '@/lib/labels';
import { getSettings } from '@/lib/queries';
import { fmtDateOnly } from '@/lib/time';

export const metadata = { title: 'Recibo' };

export default async function Recibo({ params }: { params: { id: string } }) {
  const [c, s] = await Promise.all([
    db.charge.findUnique({
      where: { id: params.id },
      include: { ...chargeInclude, patient: { select: { id: true, name: true, cpf: true, guardianName: true } } },
    }),
    getSettings(),
  ]);
  if (!c || !c.paidAt) notFound();
  const missing = !s.therapistName || !s.therapistCpf || !s.crefito;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 print:hidden">
        <Link href={`/cobrancas/${c.id}`} className="text-sm text-primary">
          ← Voltar
        </Link>
        <PrintButton />
        {missing && (
          <p className="w-full text-sm text-warning">
            Preencha nome, CPF e CREFITO em{' '}
            <Link href="/configuracoes" className="underline">
              Ajustes
            </Link>{' '}
            para o recibo valer no Imposto de Renda.
          </p>
        )}
      </div>

      <article className="mx-auto max-w-2xl space-y-6 rounded-xl border bg-white p-8 text-black print:border-0 print:p-0">
        <h1 className="text-center text-xl font-bold tracking-wide">RECIBO</h1>
        <p className="text-right text-lg font-semibold">{formatMoney(c.amountCents)}</p>
        <p className="leading-relaxed">
          Recebi de <strong>{c.patient.name}</strong>, CPF {formatCpf(c.patient.cpf)}
          {c.patient.guardianName && <> (responsável: {c.patient.guardianName})</>}, a importância de{' '}
          <strong>{formatMoney(c.amountCents)}</strong> referente a serviços de fisioterapia —{' '}
          {chargeDescription(c).toLowerCase()}, pagos em {fmtDateOnly(c.paidAt)} via{' '}
          {c.paymentMethod ? methodLabel[c.paymentMethod].toLowerCase() : '—'}.
        </p>
        <p>
          {s.clinicAddress && <>{s.clinicAddress}, </>}
          {fmtDateOnly(c.paidAt, "d 'de' MMMM 'de' yyyy")}.
        </p>
        <div className="pt-12 text-center">
          <div className="mx-auto w-72 border-t border-black pt-2">
            <p className="font-semibold">{s.therapistName || '________________'}</p>
            <p className="text-sm">Fisioterapeuta · CREFITO {s.crefito || '________'}</p>
            <p className="text-sm">CPF {s.therapistCpf ? formatCpf(s.therapistCpf) : '________'}</p>
          </div>
        </div>
      </article>
    </div>
  );
}
