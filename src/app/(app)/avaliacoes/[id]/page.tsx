import { Pencil, Printer } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { AssessmentView } from '@/components/assessment-view';
import { PrintButton } from '@/components/print-button';
import { Button } from '@/components/ui/button';
import { db } from '@/lib/db';
import { KIND_LABEL } from '@/lib/clinical/assessment';
import { formatCpf } from '@/lib/domain';
import { getSettings } from '@/lib/queries';

export const metadata = { title: 'Avaliação' };

export default async function VerAvaliacao({ params }: { params: { id: string } }) {
  const [a, s] = await Promise.all([
    db.assessment.findUnique({ where: { id: params.id }, include: { patient: true } }),
    getSettings(),
  ]);
  if (!a) notFound();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 print:hidden">
        <Link href={`/pacientes/${a.patientId}?aba=prontuario`} className="text-sm text-primary">
          ← {a.patient.name}
        </Link>
        <span className="flex-1" />
        <Button asChild variant="outline">
          <Link href={`/avaliacoes/${a.id}/editar`}>
            <Pencil /> Editar
          </Link>
        </Button>
        <PrintButton />
      </div>
      <article className="space-y-4 rounded-2xl border bg-card p-6 print:border-0 print:p-0">
        <header className="border-b pb-3">
          <h1 className="text-xl font-semibold">{KIND_LABEL[a.kind]} fisioterapêutica</h1>
          <p className="text-sm text-muted-foreground">
            Paciente: {a.patient.name} · CPF {formatCpf(a.patient.cpf)}
          </p>
        </header>
        <AssessmentView a={a} />
        <footer className="pt-10 text-center text-sm">
          <div className="mx-auto w-72 border-t pt-2">
            <p className="font-medium">{s.therapistName}</p>
            <p>Fisioterapeuta · CREFITO {s.crefito}</p>
          </div>
        </footer>
      </article>
      <p className="sr-only">
        <Printer /> Use Imprimir para salvar em PDF.
      </p>
    </div>
  );
}
