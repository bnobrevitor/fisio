import Link from 'next/link';
import { notFound } from 'next/navigation';

import { PrintButton } from '@/components/print-button';
import { db } from '@/lib/db';
import { formatCpf } from '@/lib/domain';
import { getSettings } from '@/lib/queries';
import { fmtDateOnly } from '@/lib/time';

export const metadata = { title: 'Documento' };

export default async function Documento({ params }: { params: { id: string } }) {
  const [d, s] = await Promise.all([db.document.findUnique({ where: { id: params.id }, include: { patient: true } }), getSettings()]);
  if (!d) notFound();
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 print:hidden">
        <Link href={`/pacientes/${d.patientId}?aba=documentos`} className="text-sm text-primary">
          ← {d.patient.name}
        </Link>
        <span className="flex-1" />
        <PrintButton />
      </div>
      <article className="mx-auto max-w-2xl space-y-6 rounded-xl border bg-white p-8 text-black print:border-0 print:p-0">
        <header className="border-b border-black/20 pb-3 text-center">
          <p className="text-lg font-semibold">{s.clinicName || s.therapistName}</p>
          <p className="text-xs">
            {[s.therapistName && `${s.therapistName} — Fisioterapeuta`, s.crefito && `CREFITO ${s.crefito}`, s.clinicPhone, s.clinicAddress]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </header>
        <h1 className="text-center text-xl font-bold uppercase tracking-wide">{d.title}</h1>
        <div className="whitespace-pre-line leading-relaxed">{d.body}</div>
        <p>
          {s.clinicAddress ? `${s.clinicAddress}, ` : ''}
          {fmtDateOnly(d.issuedAt, "d 'de' MMMM 'de' yyyy")}.
        </p>
        <div className="pt-12 text-center">
          <div className="mx-auto w-72 border-t border-black pt-2 text-sm">
            <p className="font-semibold">{s.therapistName || '________________'}</p>
            <p>Fisioterapeuta · CREFITO {s.crefito || '________'}</p>
            {s.therapistCpf && <p>CPF {formatCpf(s.therapistCpf)}</p>}
          </div>
        </div>
      </article>
    </div>
  );
}
