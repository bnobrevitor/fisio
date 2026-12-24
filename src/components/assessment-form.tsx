'use client';

import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';

import type { FormState } from '@/app/actions';
import { BodyChart } from '@/components/body-chart';
import { ActionForm, Submit } from '@/components/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { AssessmentData, Goal } from '@/lib/clinical/assessment';
import {
  JOINTS,
  MRC_LABELS,
  MUSCLE_GROUPS,
  RED_FLAGS,
  romPercent,
  SPECIAL_TESTS,
  TEMPLATE_SECTIONS,
  TEMPLATES,
  TEST_RESULTS,
  type TemplateKey,
  type TestResult,
} from '@/lib/clinical/catalog';
import { cn } from '@/lib/utils';

export type AssessmentInitial = {
  kind: 'INITIAL' | 'REASSESSMENT' | 'DISCHARGE';
  template: TemplateKey;
  date: string;
  chiefComplaint: string;
  medicalDiagnosis: string;
  diagnosis: string;
  prognosis: string;
  plan: string;
  goals: Goal[];
  data: AssessmentData;
};

type Action = (state: FormState, fd: FormData) => Promise<FormState>;

const selectCls =
  'h-9 rounded-md border border-input bg-background px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

function Section({ title, children, open = true }: { title: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details open={open} className="group rounded-2xl border bg-card">
      <summary className="cursor-pointer select-none px-4 py-3 font-semibold">{title}</summary>
      <div className="space-y-4 border-t p-4">{children}</div>
    </details>
  );
}

function Txt({
  label,
  value,
  onChange,
  rows = 2,
  required,
}: {
  label: string;
  value: string | undefined;
  onChange: (v: string) => void;
  rows?: number;
  required?: boolean;
}) {
  const id = label.replace(/\W+/g, '-').toLowerCase();
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {rows === 1 ? (
        <Input id={id} value={value ?? ''} onChange={(e) => onChange(e.target.value)} required={required} />
      ) : (
        <Textarea id={id} rows={rows} value={value ?? ''} onChange={(e) => onChange(e.target.value)} required={required} />
      )}
    </div>
  );
}

function NumIn({ value, onChange, label }: { value: number | null | undefined; onChange: (v: number | null) => void; label: string }) {
  return (
    <Input
      type="number"
      inputMode="decimal"
      aria-label={label}
      className="h-9 w-20"
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}
    />
  );
}

export function AssessmentForm({ action, initial }: { action: Action; initial: AssessmentInitial }) {
  const [f, setF] = useState(initial);
  const d = f.data;
  const set = <K extends keyof AssessmentInitial>(k: K, v: AssessmentInitial[K]) => setF((p) => ({ ...p, [k]: v }));
  const setData = <K extends keyof AssessmentData>(k: K, v: AssessmentData[K]) =>
    setF((p) => ({ ...p, data: { ...p.data, [k]: v } }));
  const setObj = <K extends 'anamnese' | 'vitals' | 'inspection' | 'neuro' | 'respiratory' | 'functional'>(
    k: K,
    key: string,
    v: string,
  ) => setData(k, { ...(d[k] as Record<string, string>), [key]: v } as AssessmentData[K]);

  const show = new Set(TEMPLATE_SECTIONS[f.template]);
  const [jointToAdd, setJointToAdd] = useState('');
  const [strengthToAdd, setStrengthToAdd] = useState('');
  const [testRegionToAdd, setTestRegionToAdd] = useState('');

  const addJoint = (key: string) => {
    const j = JOINTS.find((x) => x.key === key);
    if (!j) return;
    const existing = new Set(d.rom.filter((r) => r.joint === key).map((r) => r.mov));
    setData('rom', [...d.rom, ...j.movements.filter((m) => !existing.has(m.key)).map((m) => ({ joint: key, mov: m.key }))]);
  };
  const addStrength = (region: string) => {
    const g = MUSCLE_GROUPS.find((x) => x.region === region);
    if (!g) return;
    const existing = new Set(d.strength.filter((r) => r.region === region).map((r) => r.group));
    setData('strength', [...d.strength, ...g.groups.filter((x) => !existing.has(x)).map((group) => ({ region, group }))]);
  };
  const addTests = (region: string) => {
    const r = SPECIAL_TESTS.find((x) => x.region === region);
    if (!r) return;
    const existing = new Set(d.tests.map((t) => t.key));
    setData('tests', [
      ...d.tests,
      ...r.tests.filter((t) => !existing.has(t.key)).map((t) => ({ key: t.key, d: 'NT' as const, e: 'NT' as const })),
    ]);
  };

  const testInfo = new Map(SPECIAL_TESTS.flatMap((r) => r.tests.map((t) => [t.key, t])));
  const isDischarge = f.kind === 'DISCHARGE';

  return (
    <ActionForm action={action} className="space-y-3">
      <input type="hidden" name="payload" value={JSON.stringify(f)} />

      <div className="grid gap-4 rounded-2xl border bg-card p-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="kind">Tipo</Label>
          <select id="kind" className={cn(selectCls, 'h-10 w-full')} value={f.kind} onChange={(e) => set('kind', e.target.value as AssessmentInitial['kind'])}>
            <option value="INITIAL">Avaliação inicial</option>
            <option value="REASSESSMENT">Reavaliação</option>
            <option value="DISCHARGE">Alta</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="template">Modelo</Label>
          <select id="template" className={cn(selectCls, 'h-10 w-full')} value={f.template} onChange={(e) => set('template', e.target.value as TemplateKey)}>
            {Object.entries(TEMPLATES).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="date">Data</Label>
          <Input id="date" type="date" value={f.date} onChange={(e) => set('date', e.target.value)} required />
        </div>
      </div>

      <Section title="Queixa e diagnóstico médico">
        <Txt label="Queixa principal" value={f.chiefComplaint} onChange={(v) => set('chiefComplaint', v)} required={!isDischarge} />
        <Txt label="Diagnóstico médico / encaminhamento (CID se houver)" rows={1} value={f.medicalDiagnosis} onChange={(v) => set('medicalDiagnosis', v)} />
      </Section>

      {show.has('anamnese') && (
        <Section title="Anamnese" open={!isDischarge}>
          <Txt label="História da doença atual (HDA)" rows={4} value={d.anamnese.hda} onChange={(v) => setObj('anamnese', 'hda', v)} />
          <Txt label="História patológica pregressa / comorbidades" value={d.anamnese.hpp} onChange={(v) => setObj('anamnese', 'hpp', v)} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Txt label="Medicamentos em uso" value={d.anamnese.medications} onChange={(v) => setObj('anamnese', 'medications', v)} />
            <Txt label="Cirurgias" value={d.anamnese.surgeries} onChange={(v) => setObj('anamnese', 'surgeries', v)} />
            <Txt label="Exames complementares" value={d.anamnese.exams} onChange={(v) => setObj('anamnese', 'exams', v)} />
            <Txt label="Hábitos (atividade física, sono, trabalho)" value={d.anamnese.habits} onChange={(v) => setObj('anamnese', 'habits', v)} />
          </div>
          <Txt label="Expectativas do paciente" value={d.anamnese.expectations} onChange={(v) => setObj('anamnese', 'expectations', v)} />
        </Section>
      )}

      {show.has('redflags') && !isDischarge && (
        <Section title={`Bandeiras vermelhas${d.redFlags.length ? ` (${d.redFlags.length})` : ''}`} open={false}>
          <div className="grid gap-2 sm:grid-cols-2">
            {RED_FLAGS.map((r) => (
              <label key={r} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={d.redFlags.includes(r)}
                  onChange={(e) => setData('redFlags', e.target.checked ? [...d.redFlags, r] : d.redFlags.filter((x) => x !== r))}
                  className="size-4 accent-[hsl(var(--destructive))]"
                />
                {r}
              </label>
            ))}
          </div>
          {d.redFlags.length > 0 && (
            <p className="rounded-md bg-destructive-muted px-3 py-2 text-sm text-destructive">
              Bandeira vermelha presente: considere encaminhamento médico antes de prosseguir.
            </p>
          )}
        </Section>
      )}

      {show.has('bodychart') && (
        <Section title="Mapa de dor">
          <BodyChart value={d.bodyChart} onChange={(v) => setData('bodyChart', v)} />
        </Section>
      )}

      {show.has('vitals') && (
        <Section title="Sinais vitais e antropometria" open={false}>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(
              [
                ['bp', 'PA (mmHg)'],
                ['hr', 'FC (bpm)'],
                ['rr', 'FR (irpm)'],
                ['spo2', 'SpO₂ (%)'],
                ['temp', 'Temp. (°C)'],
                ['weight', 'Peso (kg)'],
                ['height', 'Altura (cm)'],
              ] as const
            ).map(([k, l]) => (
              <Txt key={k} label={l} rows={1} value={d.vitals[k]} onChange={(v) => setObj('vitals', k, v)} />
            ))}
          </div>
        </Section>
      )}

      {show.has('respiratory') && (
        <Section title="Avaliação respiratória">
          <div className="grid gap-4 sm:grid-cols-2">
            <Txt label="Padrão respiratório" value={d.respiratory.pattern} onChange={(v) => setObj('respiratory', 'pattern', v)} />
            <Txt label="Ausculta pulmonar" value={d.respiratory.auscultation} onChange={(v) => setObj('respiratory', 'auscultation', v)} />
            <Txt label="Tosse" value={d.respiratory.cough} onChange={(v) => setObj('respiratory', 'cough', v)} />
            <Txt label="Secreção" value={d.respiratory.secretion} onChange={(v) => setObj('respiratory', 'secretion', v)} />
            <Txt label="Expansibilidade torácica" value={d.respiratory.expansibility} onChange={(v) => setObj('respiratory', 'expansibility', v)} />
            <Txt label="Oxigenoterapia" value={d.respiratory.oxygen} onChange={(v) => setObj('respiratory', 'oxygen', v)} />
          </div>
          <Txt label="Observações" value={d.respiratory.notes} onChange={(v) => setObj('respiratory', 'notes', v)} />
        </Section>
      )}

      {show.has('inspection') && (
        <Section title="Inspeção e palpação" open={false}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Txt label="Postura" value={d.inspection.posture} onChange={(v) => setObj('inspection', 'posture', v)} />
            <Txt label="Marcha" value={d.inspection.gait} onChange={(v) => setObj('inspection', 'gait', v)} />
            <Txt label="Edema / cicatriz / trofismo" value={d.inspection.edema} onChange={(v) => setObj('inspection', 'edema', v)} />
            <Txt label="Palpação (pontos dolorosos, tônus)" value={d.inspection.palpation} onChange={(v) => setObj('inspection', 'palpation', v)} />
          </div>
        </Section>
      )}

      {show.has('rom') && (
        <Section title="Amplitude de movimento (goniometria)">
          <div className="flex gap-2">
            <select className={selectCls} value={jointToAdd} onChange={(e) => setJointToAdd(e.target.value)} aria-label="Articulação">
              <option value="">Escolha a articulação…</option>
              {JOINTS.map((j) => (
                <option key={j.key} value={j.key}>
                  {j.label}
                </option>
              ))}
            </select>
            <button type="button" className="inline-flex items-center gap-1 text-sm text-primary" onClick={() => jointToAdd && addJoint(jointToAdd)}>
              <Plus className="size-4" /> Adicionar
            </button>
          </div>
          {JOINTS.filter((j) => d.rom.some((r) => r.joint === j.key)).map((j) => (
            <div key={j.key} className="overflow-x-auto">
              <table className="w-full text-sm">
                <caption className="pb-1 text-left font-medium">{j.label}</caption>
                <thead className="text-xs text-muted-foreground">
                  <tr>
                    <th className="py-1 text-left font-normal">Movimento</th>
                    <th className="font-normal">Normal</th>
                    {j.bilateral ? (
                      <>
                        <th className="font-normal">D (°)</th>
                        <th className="font-normal">E (°)</th>
                      </>
                    ) : (
                      <th className="font-normal">Medida (°)</th>
                    )}
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {d.rom
                    .map((r, idx) => ({ r, idx }))
                    .filter(({ r }) => r.joint === j.key)
                    .map(({ r, idx }) => {
                      const m = j.movements.find((x) => x.key === r.mov);
                      if (!m) return null;
                      const upd = (patch: Partial<typeof r>) =>
                        setData('rom', d.rom.map((x, i) => (i === idx ? { ...x, ...patch } : x)));
                      const pct = (v: number | null | undefined) => {
                        const p = romPercent(v, m.normal);
                        return p == null ? null : (
                          <span className={cn('ml-1 text-xs', p < 75 ? 'text-destructive' : p < 90 ? 'text-warning' : 'text-success')}>
                            {p}%
                          </span>
                        );
                      };
                      return (
                        <tr key={idx} className="border-t">
                          <td className="py-1.5">{m.label}</td>
                          <td className="text-center text-muted-foreground">{m.normal}°</td>
                          {j.bilateral ? (
                            <>
                              <td className="whitespace-nowrap text-center">
                                <NumIn label={`${m.label} direito`} value={r.d} onChange={(v) => upd({ d: v })} />
                                {pct(r.d)}
                              </td>
                              <td className="whitespace-nowrap text-center">
                                <NumIn label={`${m.label} esquerdo`} value={r.e} onChange={(v) => upd({ e: v })} />
                                {pct(r.e)}
                              </td>
                            </>
                          ) : (
                            <td className="whitespace-nowrap text-center">
                              <NumIn label={m.label} value={r.value} onChange={(v) => upd({ value: v })} />
                              {pct(r.value)}
                            </td>
                          )}
                          <td>
                            <button type="button" aria-label={`Remover ${m.label}`} onClick={() => setData('rom', d.rom.filter((_, i) => i !== idx))}>
                              <Trash2 className="size-4 text-muted-foreground" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          ))}
        </Section>
      )}

      {show.has('strength') && (
        <Section title="Força muscular (MRC 0–5)" open={false}>
          <div className="flex gap-2">
            <select className={selectCls} value={strengthToAdd} onChange={(e) => setStrengthToAdd(e.target.value)} aria-label="Região">
              <option value="">Escolha a região…</option>
              {MUSCLE_GROUPS.map((g) => (
                <option key={g.region}>{g.region}</option>
              ))}
            </select>
            <button type="button" className="inline-flex items-center gap-1 text-sm text-primary" onClick={() => strengthToAdd && addStrength(strengthToAdd)}>
              <Plus className="size-4" /> Adicionar
            </button>
          </div>
          {d.strength.length > 0 && (
            <table className="w-full text-sm">
              <thead className="text-xs text-muted-foreground">
                <tr>
                  <th className="text-left font-normal">Grupo</th>
                  <th className="font-normal">D</th>
                  <th className="font-normal">E</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {d.strength.map((r, idx) => {
                  const upd = (patch: Partial<typeof r>) => setData('strength', d.strength.map((x, i) => (i === idx ? { ...x, ...patch } : x)));
                  const sel = (side: 'd' | 'e') => (
                    <select
                      className={selectCls}
                      aria-label={`${r.group} ${side === 'd' ? 'direito' : 'esquerdo'}`}
                      value={r[side] ?? ''}
                      onChange={(e) => upd({ [side]: e.target.value === '' ? null : Number(e.target.value) })}
                    >
                      <option value="">—</option>
                      {MRC_LABELS.map((l, i) => (
                        <option key={i} value={i}>
                          {l}
                        </option>
                      ))}
                    </select>
                  );
                  return (
                    <tr key={idx} className="border-t">
                      <td className="py-1.5">
                        {r.region}: {r.group}
                      </td>
                      <td className="text-center">{sel('d')}</td>
                      <td className="text-center">{sel('e')}</td>
                      <td>
                        <button type="button" aria-label={`Remover ${r.group}`} onClick={() => setData('strength', d.strength.filter((_, i) => i !== idx))}>
                          <Trash2 className="size-4 text-muted-foreground" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </Section>
      )}

      {show.has('tests') && (
        <Section title="Testes especiais" open={false}>
          <div className="flex gap-2">
            <select className={selectCls} value={testRegionToAdd} onChange={(e) => setTestRegionToAdd(e.target.value)} aria-label="Região dos testes">
              <option value="">Escolha a região…</option>
              {SPECIAL_TESTS.map((r) => (
                <option key={r.region}>{r.region}</option>
              ))}
            </select>
            <button type="button" className="inline-flex items-center gap-1 text-sm text-primary" onClick={() => testRegionToAdd && addTests(testRegionToAdd)}>
              <Plus className="size-4" /> Adicionar
            </button>
          </div>
          {d.tests.length > 0 && (
            <table className="w-full text-sm">
              <thead className="text-xs text-muted-foreground">
                <tr>
                  <th className="text-left font-normal">Teste</th>
                  <th className="font-normal">D</th>
                  <th className="font-normal">E</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {d.tests.map((t, idx) => {
                  const info = testInfo.get(t.key);
                  const upd = (patch: Partial<typeof t>) => setData('tests', d.tests.map((x, i) => (i === idx ? { ...x, ...patch } : x)));
                  const sel = (side: 'd' | 'e') => (
                    <select
                      className={cn(selectCls, t[side] === 'POS' && 'border-destructive text-destructive')}
                      aria-label={`${info?.name} ${side === 'd' ? 'direito' : 'esquerdo'}`}
                      value={t[side]}
                      onChange={(e) => upd({ [side]: e.target.value as TestResult })}
                    >
                      {Object.entries(TEST_RESULTS).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                  );
                  return (
                    <tr key={t.key} className="border-t">
                      <td className="py-1.5">
                        {info?.name ?? t.key}
                        <span className="block text-xs text-muted-foreground">{info?.hint}</span>
                      </td>
                      <td className="text-center">{sel('d')}</td>
                      <td className="text-center">{sel('e')}</td>
                      <td>
                        <button type="button" aria-label={`Remover ${info?.name}`} onClick={() => setData('tests', d.tests.filter((_, i) => i !== idx))}>
                          <Trash2 className="size-4 text-muted-foreground" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </Section>
      )}

      {show.has('perimetry') && (
        <Section title="Perimetria (cm)" open={false}>
          {d.perimetry.map((p, idx) => {
            const upd = (patch: Partial<typeof p>) => setData('perimetry', d.perimetry.map((x, i) => (i === idx ? { ...x, ...patch } : x)));
            return (
              <div key={idx} className="flex flex-wrap items-center gap-2">
                <Input className="h-9 flex-1" placeholder="Local (ex.: 10 cm acima da patela)" value={p.site} onChange={(e) => upd({ site: e.target.value })} aria-label="Local da medida" />
                D <NumIn label="Direito" value={p.d} onChange={(v) => upd({ d: v })} />E{' '}
                <NumIn label="Esquerdo" value={p.e} onChange={(v) => upd({ e: v })} />
                <button type="button" aria-label="Remover medida" onClick={() => setData('perimetry', d.perimetry.filter((_, i) => i !== idx))}>
                  <Trash2 className="size-4 text-muted-foreground" />
                </button>
              </div>
            );
          })}
          <button type="button" className="inline-flex items-center gap-1 text-sm text-primary" onClick={() => setData('perimetry', [...d.perimetry, { site: '' }])}>
            <Plus className="size-4" /> Adicionar medida
          </button>
        </Section>
      )}

      {show.has('neuro') && (
        <Section title="Exame neurológico" open={false}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Txt label="Sensibilidade / dermátomos" value={d.neuro.sensibility} onChange={(v) => setObj('neuro', 'sensibility', v)} />
            <Txt label="Reflexos / miótomos" value={d.neuro.reflexes} onChange={(v) => setObj('neuro', 'reflexes', v)} />
          </div>
        </Section>
      )}

      {show.has('functional') && (
        <Section title="Avaliação funcional" open={false}>
          <Txt label="Atividades limitadas, transferências, marcha, AVDs" rows={3} value={d.functional.notes} onChange={(v) => setObj('functional', 'notes', v)} />
          <p className="text-xs text-muted-foreground">Testes com pontuação (TUG, sentar-levantar, Berg…) ficam na aba Escalas do paciente.</p>
        </Section>
      )}

      <Section title={isDischarge ? 'Condição na alta' : 'Diagnóstico, prognóstico e plano'}>
        {isDischarge && (
          <Txt label="Motivo da alta" rows={1} value={d.dischargeReason} onChange={(v) => setData('dischargeReason', v)} />
        )}
        <Txt
          label={isDischarge ? 'Condição funcional na alta' : 'Diagnóstico cinesiológico-funcional'}
          rows={3}
          value={f.diagnosis}
          onChange={(v) => set('diagnosis', v)}
          required
        />
        {!isDischarge && <Txt label="Prognóstico" value={f.prognosis} onChange={(v) => set('prognosis', v)} />}
        <Txt
          label={isDischarge ? 'Orientações pós-alta' : 'Plano terapêutico (condutas, frequência, duração)'}
          rows={3}
          value={f.plan}
          onChange={(v) => set('plan', v)}
        />

        {!isDischarge && (
          <div className="space-y-2">
            <Label>Objetivos (com meta mensurável)</Label>
            {f.goals.map((g, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  aria-label="Objetivo atingido"
                  checked={g.achieved}
                  onChange={(e) => set('goals', f.goals.map((x, i) => (i === idx ? { ...x, achieved: e.target.checked } : x)))}
                  className="size-4 accent-[hsl(var(--success))]"
                />
                <Input
                  className="h-9"
                  value={g.text}
                  placeholder="Ex.: Flexão de ombro ≥ 160° em 6 semanas"
                  onChange={(e) => set('goals', f.goals.map((x, i) => (i === idx ? { ...x, text: e.target.value } : x)))}
                  aria-label={`Objetivo ${idx + 1}`}
                />
                <button type="button" aria-label="Remover objetivo" onClick={() => set('goals', f.goals.filter((_, i) => i !== idx))}>
                  <Trash2 className="size-4 text-muted-foreground" />
                </button>
              </div>
            ))}
            <button type="button" className="inline-flex items-center gap-1 text-sm text-primary" onClick={() => set('goals', [...f.goals, { text: '', achieved: false }])}>
              <Plus className="size-4" /> Adicionar objetivo
            </button>
          </div>
        )}
      </Section>

      <div className="sticky bottom-16 z-10 flex justify-end md:bottom-4">
        <Submit size="lg" className="shadow-3">
          Salvar {f.kind === 'DISCHARGE' ? 'alta' : f.kind === 'REASSESSMENT' ? 'reavaliação' : 'avaliação'}
        </Submit>
      </div>
    </ActionForm>
  );
}
