import { notFound } from 'next/navigation';

import { saveAssessment } from '@/app/actions';
import { AssessmentForm } from '@/components/assessment-form';
import { db } from '@/lib/db';
import { readAssessmentData, readGoals } from '@/lib/clinical/assessment';
import { TEMPLATES, type TemplateKey } from '@/lib/clinical/catalog';
import { dateOnlyToISO } from '@/lib/time';

export const metadata = { title: 'Editar avaliação' };

export default async function EditarAvaliacao({ params }: { params: { id: string } }) {
  const a = await db.assessment.findUnique({ where: { id: params.id }, include: { patient: { select: { name: true } } } });
  if (!a) notFound();
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Editar avaliação</h1>
        <p className="text-sm text-muted-foreground">{a.patient.name}</p>
      </div>
      <AssessmentForm
        action={saveAssessment.bind(null, a.patientId, a.id)}
        initial={{
          kind: a.kind,
          template: (a.template in TEMPLATES ? a.template : 'GENERAL') as TemplateKey,
          date: dateOnlyToISO(a.date),
          chiefComplaint: a.chiefComplaint,
          medicalDiagnosis: a.medicalDiagnosis,
          diagnosis: a.diagnosis,
          prognosis: a.prognosis,
          plan: a.plan,
          goals: readGoals(a.goals),
          data: readAssessmentData(a.data),
        }}
      />
    </div>
  );
}
