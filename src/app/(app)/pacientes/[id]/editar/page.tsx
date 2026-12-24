import { notFound } from 'next/navigation';

import { PatientForm } from '@/components/patient-form';
import { db } from '@/lib/db';

export const metadata = { title: 'Editar paciente' };

export default async function EditarPaciente({ params }: { params: { id: string } }) {
  const patient = await db.patient.findUnique({ where: { id: params.id } });
  if (!patient) notFound();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Editar paciente</h1>
      <PatientForm patient={patient} />
    </div>
  );
}
