import { notFound } from 'next/navigation';

import { saveAssessment } from '@/app/actions';
import { AssessmentForm, type AssessmentInitial } from '@/components/assessment-form';
import { db } from '@/lib/db';
import { readAssessmentData, readGoals } from '@/lib/clinical/assessment';
import { TEMPLATES, type TemplateKey } from '@/lib/clinical/catalog';
import { todayISO } from '@/lib/time';

export const metadata = { title: 'Avaliação' };

const KINDS = ['INITIAL', 'REASSESSMENT', 'DISCHARGE'] as const;

export default async function NovaAvaliacao({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { tipo?: string; modelo?: string };
}) {
  const patient = await db.patient.findUnique({
    where: { id: params.id },
    select: { id: true, name: true, assessments: { orderBy: { date: 'desc' }, take: 1 } },
  });
  if (!patient) notFound();
  const last = patient.assessments[0];
  const kind = KINDS.find((k) => k === searchParams.tipo) ?? (last ? 'REASSESSMENT' : 'INITIAL');
  const template = (searchParams.modelo && searchParams.modelo in TEMPLATES
    ? searchParams.modelo
    : (last?.template ?? 'ORTHO')) as TemplateKey;

  // Reavaliação/alta partem da última avaliação: mesmas articulações e testes para comparar.
  const lastData = last ? readAssessmentData(last.data) : null;
  const initial: AssessmentInitial = {
    kind,
    template,
    date: todayISO(),
    chiefComplaint: kind !== 'INITIAL' && last ? last.chiefComplaint : '',
    medicalDiagnosis: kind !== 'INITIAL' && last ? last.medicalDiagnosis : '',
    diagnosis: kind === 'REASSESSMENT' && last ? last.diagnosis : '',
    prognosis: kind === 'REASSESSMENT' && last ? last.prognosis : '',
    plan: kind === 'REASSESSMENT' && last ? last.plan : '',
    goals: kind === 'REASSESSMENT' && last ? readGoals(last.goals) : [],
    data:
      kind !== 'INITIAL' && lastData
        ? {
            ...readAssessmentData({}),
            anamnese: lastData.anamnese,
            rom: lastData.rom.map((r) => ({ joint: r.joint, mov: r.mov })),
            strength: lastData.strength.map((s) => ({ region: s.region, group: s.group })),
            tests: lastData.tests.map((t) => ({ key: t.key, d: 'NT' as const, e: 'NT' as const })),
            perimetry: lastData.perimetry.map((p) => ({ site: p.site })),
          }
        : readAssessmentData({}),
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">
          {kind === 'INITIAL' ? 'Avaliação inicial' : kind === 'REASSESSMENT' ? 'Reavaliação' : 'Alta'}
        </h1>
        <p className="text-sm text-muted-foreground">
          {patient.name}
          {kind !== 'INITIAL' && last && ' · medidas da última avaliação prontas para remedir'}
        </p>
      </div>
      <AssessmentForm action={saveAssessment.bind(null, patient.id, null)} initial={initial} />
    </div>
  );
}
