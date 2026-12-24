import { notFound } from 'next/navigation';

import { saveHomeProgram } from '@/app/actions';
import { ProgramBuilder } from '@/components/program-builder';
import { db } from '@/lib/db';
import { readProgramItems } from '@/lib/clinical/exercises';

export const metadata = { title: 'Novo programa de exercícios' };

export default async function NovoPrograma({ params, searchParams }: { params: { id: string }; searchParams: { base?: string } }) {
  const patient = await db.patient.findUnique({ where: { id: params.id }, select: { id: true, name: true } });
  if (!patient) notFound();
  // "base": parte de um programa anterior para ajustar a progressão.
  const base = searchParams.base
    ? await db.homeProgram.findFirst({ where: { id: searchParams.base, patientId: patient.id } })
    : null;
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Programa de exercícios para casa</h1>
        <p className="text-sm text-muted-foreground">{patient.name}</p>
      </div>
      <ProgramBuilder action={saveHomeProgram.bind(null, patient.id)} initialItems={base ? readProgramItems(base.items) : []} />
    </div>
  );
}
