import { notFound } from 'next/navigation';

import { createPackage } from '@/app/actions';
import { ActionForm, Field, Submit } from '@/components/form';
import { db } from '@/lib/db';
import { todayISO } from '@/lib/time';

export const metadata = { title: 'Novo pacote' };

export default async function NovoPacote({ params }: { params: { id: string } }) {
  const patient = await db.patient.findUnique({ where: { id: params.id }, select: { id: true, name: true } });
  if (!patient) notFound();
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Novo pacote</h1>
        <p className="text-sm text-muted-foreground">{patient.name}</p>
      </div>
      <ActionForm action={createPackage.bind(null, patient.id)} className="rounded-2xl border bg-card p-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nº de sessões" name="totalSessions" type="number" min={1} defaultValue={10} required />
          <Field label="Preço total (R$)" name="price" inputMode="decimal" placeholder="1.200,00" required />
          <Field
            label="Parcelas"
            name="installments"
            type="number"
            min={1}
            max={24}
            defaultValue={1}
            required
            hint="Iguais, vencendo mês a mês a partir da compra. 1 = à vista. Dá para editar cada parcela depois."
          />
          <Field label="Data da compra" name="purchasedAt" type="date" defaultValue={todayISO()} required />
          <Field label="Validade (opcional)" name="expiresAt" type="date" hint="Só avisa quando vencer." />
        </div>
        <Submit>Criar pacote e agendar sessões</Submit>
      </ActionForm>
    </div>
  );
}
