// Modelos de documento. O texto gerado é um rascunho: o fisio revisa e edita antes de emitir.
import type { DocumentKind } from '@prisma/client';

import { readGoals } from './clinical/assessment';
import { compareScores, SCALES_BY_KEY } from './clinical/scales';
import { formatCpf } from './domain';
import { fmtDateOnly, fmtLocal } from './time';

export const DOC_LABEL: Record<DocumentKind, string> = {
  ATTESTATION: 'Atestado',
  ATTENDANCE: 'Declaração de comparecimento',
  REPORT: 'Relatório fisioterapêutico',
  CONSENT: 'Termo de consentimento',
};

type Ctx = {
  patient: { name: string; cpf: string; guardianName: string | null };
  therapist: { name: string; crefito: string };
  clinicName: string;
  today: Date;
  session?: { startsAt: Date; durationMinutes: number } | null;
  assessment?: {
    date: Date;
    diagnosis: string;
    medicalDiagnosis: string;
    plan: string;
    goals: unknown;
  } | null;
  sessions?: { startsAt: Date; status: string; procedures: unknown }[];
  scales?: { scale: string; date: Date; score: number }[];
};

const who = (c: Ctx) =>
  `${c.patient.name}, CPF ${formatCpf(c.patient.cpf)}${c.patient.guardianName ? ` (responsável: ${c.patient.guardianName})` : ''}`;
const where = (c: Ctx) => (c.clinicName ? `na ${c.clinicName}` : 'neste serviço de fisioterapia');

export function draftDocument(kind: DocumentKind, c: Ctx): { title: string; body: string } {
  switch (kind) {
    case 'ATTENDANCE': {
      const s = c.session;
      const end = s ? new Date(s.startsAt.getTime() + s.durationMinutes * 60000) : null;
      const quando = s
        ? `no dia ${fmtLocal(s.startsAt, 'dd/MM/yyyy')}, das ${fmtLocal(s.startsAt, 'HH:mm')} às ${fmtLocal(end!, 'HH:mm')}`
        : `no dia ${fmtDateOnly(c.today)}`;
      return {
        title: DOC_LABEL.ATTENDANCE,
        body: `Declaro, para os devidos fins, que ${who(c)}, compareceu a atendimento fisioterapêutico ${where(c)} ${quando}.`,
      };
    }
    case 'ATTESTATION':
      return {
        title: DOC_LABEL.ATTESTATION,
        body:
          `Atesto, para os devidos fins, que ${who(c)}, encontra-se em tratamento fisioterapêutico ${where(c)}` +
          `${c.assessment?.diagnosis ? `, apresentando ${c.assessment.diagnosis.charAt(0).toLowerCase()}${c.assessment.diagnosis.slice(1)}` : ''}` +
          `, necessitando de afastamento de suas atividades por ___ dia(s), a partir de ${fmtDateOnly(c.today)}.` +
          `\n\n(CID informado apenas com autorização do paciente: ______)`,
      };
    case 'REPORT': {
      const a = c.assessment;
      const done = (c.sessions ?? []).filter((s) => s.status === 'DONE').sort((x, y) => x.startsAt.getTime() - y.startsAt.getTime());
      const freq = new Map<string, number>();
      for (const s of done)
        for (const p of Array.isArray(s.procedures) ? s.procedures : []) if (typeof p === 'string') freq.set(p, (freq.get(p) ?? 0) + 1);
      const top = [...freq.entries()].sort((x, y) => y[1] - x[1]).slice(0, 6).map(([p]) => p);
      const byScale = new Map<string, { date: Date; score: number }[]>();
      for (const r of c.scales ?? []) byScale.set(r.scale, [...(byScale.get(r.scale) ?? []), r]);
      const scaleLines = [...byScale.entries()]
        .map(([k, l]) => {
          const def = SCALES_BY_KEY[k];
          if (!def) return null;
          const f = l[0];
          const last = l[l.length - 1];
          if (l.length === 1) return `- ${def.name}: ${last.score}${def.unit} em ${fmtDateOnly(last.date)} (${def.interpret(last.score)}).`;
          const cmp = compareScores(def, f.score, last.score);
          return `- ${def.name}: de ${f.score}${def.unit} (${fmtDateOnly(f.date)}) para ${last.score}${def.unit} (${fmtDateOnly(last.date)})${cmp.better == null ? '' : cmp.better ? ', melhora' : ', piora'}${cmp.relevant ? ' clinicamente relevante' : ''}.`;
        })
        .filter(Boolean);
      const goals = readGoals(a?.goals);
      return {
        title: DOC_LABEL.REPORT,
        body: [
          `Paciente: ${who(c)}.`,
          a?.medicalDiagnosis ? `Diagnóstico médico: ${a.medicalDiagnosis}.` : '',
          a ? `Avaliação fisioterapêutica em ${fmtDateOnly(a.date)}. Diagnóstico cinesiológico-funcional: ${a.diagnosis}.` : '',
          done.length
            ? `Realizou ${done.length} sessão(ões) de fisioterapia entre ${fmtLocal(done[0].startsAt, 'dd/MM/yyyy')} e ${fmtLocal(done[done.length - 1].startsAt, 'dd/MM/yyyy')}.`
            : '',
          top.length ? `Condutas utilizadas: ${top.join(', ')}.` : '',
          scaleLines.length ? `Evolução por instrumentos padronizados:\n${scaleLines.join('\n')}` : '',
          goals.length
            ? `Objetivos: ${goals.filter((g) => g.achieved).length} de ${goals.length} atingidos${goals.some((g) => g.achieved) ? ` (${goals.filter((g) => g.achieved).map((g) => g.text).join('; ')})` : ''}.`
            : '',
          a?.plan ? `Plano / recomendações: ${a.plan}` : 'Recomendações: ______',
        ]
          .filter(Boolean)
          .join('\n\n'),
      };
    }
    case 'CONSENT':
      return {
        title: 'Termo de consentimento livre e esclarecido',
        body:
          `Eu, ${who(c)}, declaro que fui informado(a) de forma clara sobre a avaliação e o tratamento fisioterapêutico propostos, seus objetivos, benefícios esperados, possíveis desconfortos e alternativas, e que tive oportunidade de esclarecer minhas dúvidas.\n\n` +
          `Autorizo a realização do tratamento fisioterapêutico ${where(c)}, sob responsabilidade de ${c.therapist.name || '__________'}, CREFITO ${c.therapist.crefito || '______'}, ciente de que posso interrompê-lo a qualquer momento.\n\n` +
          `Autorizo também o registro e a guarda dos meus dados pessoais e de saúde em prontuário, com sigilo, exclusivamente para fins de atendimento, conforme a Lei Geral de Proteção de Dados (Lei 13.709/2018) e as normas do COFFITO.\n\n` +
          `Assinatura do paciente/responsável: ______________________________`,
      };
  }
}
