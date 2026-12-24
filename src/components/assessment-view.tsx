import type { Assessment } from '@prisma/client';

import { BodyChart } from '@/components/body-chart';
import { KIND_LABEL, readAssessmentData, readGoals } from '@/lib/clinical/assessment';
import { JOINTS, MRC_LABELS, romPercent, SPECIAL_TESTS, TEMPLATES, TEST_RESULTS, type TemplateKey } from '@/lib/clinical/catalog';
import { fmtDateOnly } from '@/lib/time';
import { cn } from '@/lib/utils';

function Row({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <div>
      <dt className="text-[13px] text-muted-foreground">{label}</dt>
      <dd className="whitespace-pre-line">{value}</dd>
    </div>
  );
}

const testInfo = new Map(SPECIAL_TESTS.flatMap((r) => r.tests.map((t) => [t.key, t])));

/** Avaliação completa em modo leitura (prontuário, impressão). */
export function AssessmentView({ a, compact }: { a: Assessment; compact?: boolean }) {
  const d = readAssessmentData(a.data);
  const goals = readGoals(a.goals);
  const vitals = Object.entries({
    PA: d.vitals.bp,
    FC: d.vitals.hr,
    FR: d.vitals.rr,
    'SpO₂': d.vitals.spo2,
    Temp: d.vitals.temp,
    Peso: d.vitals.weight,
    Altura: d.vitals.height,
  }).filter(([, v]) => v);

  return (
    <div className="space-y-4 text-sm">
      <p className="text-xs text-muted-foreground">
        {KIND_LABEL[a.kind]} · {fmtDateOnly(a.date)} · Modelo {TEMPLATES[a.template as TemplateKey] ?? a.template}
      </p>
      <dl className="grid gap-3 sm:grid-cols-2">
        <Row label="Queixa principal" value={a.chiefComplaint} />
        <Row label="Diagnóstico médico" value={a.medicalDiagnosis} />
        {a.kind === 'DISCHARGE' && <Row label="Motivo da alta" value={d.dischargeReason} />}
      </dl>

      {d.redFlags.length > 0 && (
        <p className="rounded-md bg-destructive-muted px-3 py-2 text-destructive">
          Bandeiras vermelhas: {d.redFlags.join(', ')}
        </p>
      )}

      {!compact && (
        <dl className="grid gap-3 sm:grid-cols-2">
          <Row label="HDA" value={d.anamnese.hda} />
          <Row label="HPP / comorbidades" value={d.anamnese.hpp} />
          <Row label="Medicamentos" value={d.anamnese.medications} />
          <Row label="Cirurgias" value={d.anamnese.surgeries} />
          <Row label="Exames" value={d.anamnese.exams} />
          <Row label="Hábitos" value={d.anamnese.habits} />
          <Row label="Expectativas" value={d.anamnese.expectations} />
          <Row label="Postura" value={d.inspection.posture} />
          <Row label="Marcha" value={d.inspection.gait} />
          <Row label="Edema / trofismo" value={d.inspection.edema} />
          <Row label="Palpação" value={d.inspection.palpation} />
          <Row label="Sensibilidade" value={d.neuro.sensibility} />
          <Row label="Reflexos" value={d.neuro.reflexes} />
          <Row label="Padrão respiratório" value={d.respiratory.pattern} />
          <Row label="Ausculta" value={d.respiratory.auscultation} />
          <Row label="Tosse / secreção" value={[d.respiratory.cough, d.respiratory.secretion].filter(Boolean).join(' · ')} />
          <Row label="Expansibilidade" value={d.respiratory.expansibility} />
          <Row label="Oxigenoterapia" value={d.respiratory.oxygen} />
          <Row label="Funcional" value={d.functional.notes} />
        </dl>
      )}

      {vitals.length > 0 && <p className="text-muted-foreground">{vitals.map(([k, v]) => `${k} ${v}`).join(' · ')}</p>}

      {d.bodyChart.length > 0 && !compact && <BodyChart value={d.bodyChart} readOnly />}

      {d.rom.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full">
            <caption className="pb-1 text-left text-[13px] text-muted-foreground">
              Goniometria (°)
            </caption>
            <tbody>
              {d.rom.map((r, i) => {
                const j = JOINTS.find((x) => x.key === r.joint);
                const m = j?.movements.find((x) => x.key === r.mov);
                if (!j || !m) return null;
                const cell = (v: number | null | undefined) => {
                  if (v == null) return '—';
                  const p = romPercent(v, m.normal);
                  return (
                    <span className={cn(p != null && p < 75 && 'font-medium text-destructive')}>
                      {v}° {p != null && <span className="text-xs text-muted-foreground">({p}%)</span>}
                    </span>
                  );
                };
                return (
                  <tr key={i} className="border-t">
                    <td className="py-1">
                      {j.label} — {m.label}
                    </td>
                    <td className="text-muted-foreground">nl {m.normal}°</td>
                    {j.bilateral ? (
                      <>
                        <td>D {cell(r.d)}</td>
                        <td>E {cell(r.e)}</td>
                      </>
                    ) : (
                      <td colSpan={2}>{cell(r.value)}</td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {d.strength.length > 0 && (
        <div>
          <p className="text-[13px] text-muted-foreground">Força (MRC)</p>
          <ul className="grid gap-x-4 sm:grid-cols-2">
            {d.strength.map((s, i) => (
              <li key={i}>
                {s.region} {s.group}: D {s.d ?? '—'} · E {s.e ?? '—'}
                {[s.d, s.e].some((v) => v != null && v < 4) && <span className="text-destructive"> ↓</span>}
              </li>
            ))}
          </ul>
          <p className="sr-only">{MRC_LABELS.join('; ')}</p>
        </div>
      )}

      {d.tests.some((t) => t.d !== 'NT' || t.e !== 'NT') && (
        <div>
          <p className="text-[13px] text-muted-foreground">Testes especiais</p>
          <ul className="grid gap-x-4 sm:grid-cols-2">
            {d.tests
              .filter((t) => t.d !== 'NT' || t.e !== 'NT')
              .map((t) => (
                <li key={t.key} className={cn((t.d === 'POS' || t.e === 'POS') && 'font-medium text-destructive')}>
                  {testInfo.get(t.key)?.name ?? t.key}: D {TEST_RESULTS[t.d].toLowerCase()} · E {TEST_RESULTS[t.e].toLowerCase()}
                </li>
              ))}
          </ul>
        </div>
      )}

      {d.perimetry.length > 0 && (
        <p>
          <span className="text-[13px] text-muted-foreground">Perimetria: </span>
          {d.perimetry.map((p) => `${p.site}: D ${p.d ?? '—'} / E ${p.e ?? '—'} cm`).join(' · ')}
        </p>
      )}

      <dl className="space-y-3 rounded-lg bg-primary-muted/50 p-3">
        <Row label={a.kind === 'DISCHARGE' ? 'Condição na alta' : 'Diagnóstico cinesiológico-funcional'} value={a.diagnosis} />
        <Row label="Prognóstico" value={a.prognosis} />
        <Row label={a.kind === 'DISCHARGE' ? 'Orientações pós-alta' : 'Plano terapêutico'} value={a.plan} />
        {goals.length > 0 && (
          <div>
            <dt className="text-[13px] text-muted-foreground">Objetivos</dt>
            <dd>
              <ul>
                {goals.map((g, i) => (
                  <li key={i} className={cn(g.achieved && 'text-success')}>
                    {g.achieved ? '✓' : '○'} {g.text}
                  </li>
                ))}
              </ul>
            </dd>
          </div>
        )}
      </dl>
    </div>
  );
}
