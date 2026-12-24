'use client';

import { PAIN_TYPES } from '@/lib/clinical/catalog';
import { cn } from '@/lib/utils';

export type PainMark = { region: string; intensity: number; types: string[] };

type Shape =
  | { k: string; label: string; e: [number, number, number, number] } // ellipse cx cy rx ry
  | { k: string; label: string; r: [number, number, number, number] }; // rect x y w h

// Vista anterior: o lado DIREITO do paciente aparece à ESQUERDA de quem olha.
const FRONT: Shape[] = [
  { k: 'f:cabeca', label: 'Cabeça/face', e: [100, 34, 21, 26] },
  { k: 'f:pescoco', label: 'Pescoço (anterior)', r: [90, 60, 20, 16] },
  { k: 'f:ombro_d', label: 'Ombro D', e: [64, 88, 15, 12] },
  { k: 'f:ombro_e', label: 'Ombro E', e: [136, 88, 15, 12] },
  { k: 'f:torax', label: 'Tórax', r: [76, 78, 48, 60] },
  { k: 'f:abdome', label: 'Abdome', r: [77, 138, 46, 48] },
  { k: 'f:braco_d', label: 'Braço D', r: [44, 100, 17, 52] },
  { k: 'f:braco_e', label: 'Braço E', r: [139, 100, 17, 52] },
  { k: 'f:cotovelo_d', label: 'Cotovelo D', e: [52, 160, 10, 8] },
  { k: 'f:cotovelo_e', label: 'Cotovelo E', e: [148, 160, 10, 8] },
  { k: 'f:antebraco_d', label: 'Antebraço D', r: [40, 168, 17, 48] },
  { k: 'f:antebraco_e', label: 'Antebraço E', r: [143, 168, 17, 48] },
  { k: 'f:mao_d', label: 'Punho/mão D', e: [47, 232, 11, 16] },
  { k: 'f:mao_e', label: 'Punho/mão E', e: [153, 232, 11, 16] },
  { k: 'f:quadril_d', label: 'Quadril/virilha D', r: [76, 186, 24, 30] },
  { k: 'f:quadril_e', label: 'Quadril/virilha E', r: [100, 186, 24, 30] },
  { k: 'f:coxa_d', label: 'Coxa D (anterior)', r: [77, 218, 22, 70] },
  { k: 'f:coxa_e', label: 'Coxa E (anterior)', r: [101, 218, 22, 70] },
  { k: 'f:joelho_d', label: 'Joelho D', e: [88, 300, 12, 12] },
  { k: 'f:joelho_e', label: 'Joelho E', e: [112, 300, 12, 12] },
  { k: 'f:perna_d', label: 'Perna D (anterior)', r: [80, 314, 17, 66] },
  { k: 'f:perna_e', label: 'Perna E (anterior)', r: [103, 314, 17, 66] },
  { k: 'f:pe_d', label: 'Tornozelo/pé D', e: [87, 396, 12, 14] },
  { k: 'f:pe_e', label: 'Tornozelo/pé E', e: [113, 396, 12, 14] },
];

// Vista posterior: o lado DIREITO do paciente aparece à DIREITA de quem olha.
const BACK: Shape[] = [
  { k: 'b:cabeca', label: 'Cabeça (occipital)', e: [100, 34, 21, 26] },
  { k: 'b:cervical', label: 'Cervical', r: [90, 60, 20, 18] },
  { k: 'b:ombro_e', label: 'Ombro/escápula E', e: [66, 92, 17, 15] },
  { k: 'b:ombro_d', label: 'Ombro/escápula D', e: [134, 92, 17, 15] },
  { k: 'b:toracica', label: 'Torácica', r: [84, 80, 32, 56] },
  { k: 'b:lombar', label: 'Lombar', r: [78, 136, 44, 44] },
  { k: 'b:braco_e', label: 'Braço E (posterior)', r: [44, 106, 17, 46] },
  { k: 'b:braco_d', label: 'Braço D (posterior)', r: [139, 106, 17, 46] },
  { k: 'b:antebraco_e', label: 'Antebraço E (posterior)', r: [40, 160, 17, 56] },
  { k: 'b:antebraco_d', label: 'Antebraço D (posterior)', r: [143, 160, 17, 56] },
  { k: 'b:sacral', label: 'Sacral', r: [92, 180, 16, 22] },
  { k: 'b:gluteo_e', label: 'Glúteo E', r: [74, 182, 18, 34] },
  { k: 'b:gluteo_d', label: 'Glúteo D', r: [108, 182, 18, 34] },
  { k: 'b:coxa_e', label: 'Coxa E (posterior)', r: [77, 218, 22, 70] },
  { k: 'b:coxa_d', label: 'Coxa D (posterior)', r: [101, 218, 22, 70] },
  { k: 'b:poplitea_e', label: 'Fossa poplítea E', e: [88, 300, 11, 11] },
  { k: 'b:poplitea_d', label: 'Fossa poplítea D', e: [112, 300, 11, 11] },
  { k: 'b:panturrilha_e', label: 'Panturrilha E', r: [80, 314, 17, 66] },
  { k: 'b:panturrilha_d', label: 'Panturrilha D', r: [103, 314, 17, 66] },
  { k: 'b:calcanhar_e', label: 'Calcanhar E', e: [87, 396, 12, 14] },
  { k: 'b:calcanhar_d', label: 'Calcanhar D', e: [113, 396, 12, 14] },
];

export const REGION_LABEL: Record<string, string> = Object.fromEntries(
  [...FRONT, ...BACK].map((s) => [s.k, s.label]),
);

/** Cor de 0 (amarelo) a 10 (vermelho). */
export function painColor(i: number) {
  return `hsl(${50 - i * 5} 90% ${55 - i * 1.5}%)`;
}

function Figure({
  title,
  shapes,
  marks,
  onToggle,
  readOnly,
}: {
  title: string;
  shapes: Shape[];
  marks: Map<string, PainMark>;
  onToggle?: (k: string) => void;
  readOnly?: boolean;
}) {
  return (
    <figure className="flex flex-col items-center">
      <svg viewBox="20 0 160 420" className="h-72 w-auto md:h-96" role="group" aria-label={title}>
        {shapes.map((s) => {
          const m = marks.get(s.k);
          const common = {
            fill: m ? painColor(m.intensity) : 'hsl(var(--muted))',
            stroke: 'hsl(var(--border))',
            strokeWidth: 1.5,
            className: cn(!readOnly && 'cursor-pointer hover:opacity-80'),
            onClick: readOnly ? undefined : () => onToggle?.(s.k),
            role: readOnly ? undefined : 'button',
            'aria-label': `${s.label}${m ? `, dor ${m.intensity}` : ''}`,
            'aria-pressed': readOnly ? undefined : Boolean(m),
          };
          return 'e' in s ? (
            <ellipse key={s.k} cx={s.e[0]} cy={s.e[1]} rx={s.e[2]} ry={s.e[3]} {...common}>
              <title>{s.label}</title>
            </ellipse>
          ) : (
            <rect key={s.k} x={s.r[0]} y={s.r[1]} width={s.r[2]} height={s.r[3]} rx={7} {...common}>
              <title>{s.label}</title>
            </rect>
          );
        })}
      </svg>
      <figcaption className="text-xs text-muted-foreground">{title}</figcaption>
    </figure>
  );
}

export function BodyChart({
  value,
  onChange,
  readOnly,
}: {
  value: PainMark[];
  onChange?: (v: PainMark[]) => void;
  readOnly?: boolean;
}) {
  const marks = new Map(value.map((m) => [m.region, m]));
  const toggle = (k: string) =>
    onChange?.(marks.has(k) ? value.filter((m) => m.region !== k) : [...value, { region: k, intensity: 5, types: [] }]);
  const update = (k: string, patch: Partial<PainMark>) =>
    onChange?.(value.map((m) => (m.region === k ? { ...m, ...patch } : m)));

  return (
    <div className="space-y-3">
      <div className="flex justify-center gap-4">
        <Figure title="Anterior" shapes={FRONT} marks={marks} onToggle={toggle} readOnly={readOnly} />
        <Figure title="Posterior" shapes={BACK} marks={marks} onToggle={toggle} readOnly={readOnly} />
      </div>
      {!readOnly && value.length === 0 && (
        <p className="text-center text-sm text-muted-foreground">Toque nas regiões onde o paciente sente dor.</p>
      )}
      <ul className="space-y-2">
        {value.map((m) => (
          <li key={m.region} className="rounded-lg border p-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="size-3 rounded-full" style={{ background: painColor(m.intensity) }} aria-hidden />
              <span className="font-medium">{REGION_LABEL[m.region] ?? m.region}</span>
              {readOnly ? (
                <span className="text-sm">Dor {m.intensity}/10</span>
              ) : (
                <label className="flex items-center gap-2 text-sm">
                  Dor
                  <input
                    type="range"
                    min={0}
                    max={10}
                    value={m.intensity}
                    onChange={(e) => update(m.region, { intensity: Number(e.target.value) })}
                    className="w-32 accent-[hsl(var(--tape))]"
                  />
                  <span className="w-8 tabular-nums">{m.intensity}</span>
                </label>
              )}
              {!readOnly && (
                <button type="button" onClick={() => toggle(m.region)} className="ml-auto text-sm text-destructive">
                  Remover
                </button>
              )}
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(readOnly ? m.types : PAIN_TYPES).map((t) => {
                const on = m.types.includes(t);
                return readOnly ? (
                  <span key={t} className="rounded-full bg-muted px-2 py-0.5 text-xs">
                    {t}
                  </span>
                ) : (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={on}
                    onClick={() => update(m.region, { types: on ? m.types.filter((x) => x !== t) : [...m.types, t] })}
                    className={cn(
                      'flex h-9 items-center rounded-full border px-3 text-[13px] transition-colors duration-150',
                      on ? 'border-transparent bg-accent-muted text-accent-muted-foreground' : 'text-muted-foreground hover:bg-muted',
                    )}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
