import { z } from 'zod';

// Conteúdo clínico da avaliação, guardado em Assessment.data (JSON).

const s = z.string().trim().max(5000).default('');
const num = z.number().finite().nullable().optional();
const testResult = z.enum(['NT', 'NEG', 'POS']).default('NT');

export const assessmentDataSchema = z.object({
  anamnese: z
    .object({
      hda: s, // história da doença atual
      hpp: s, // história patológica pregressa
      medications: s,
      surgeries: s,
      exams: s,
      habits: s,
      expectations: s,
    })
    .partial()
    .default({}),
  redFlags: z.array(z.string().max(200)).max(30).default([]),
  bodyChart: z
    .array(
      z.object({
        region: z.string().max(40),
        intensity: z.number().int().min(0).max(10),
        types: z.array(z.string().max(40)).max(10).default([]),
      }),
    )
    .max(60)
    .default([]),
  vitals: z
    .object({ bp: s, hr: s, rr: s, spo2: s, temp: s, weight: s, height: s })
    .partial()
    .default({}),
  inspection: z.object({ posture: s, gait: s, edema: s, palpation: s, notes: s }).partial().default({}),
  rom: z
    .array(z.object({ joint: z.string().max(40), mov: z.string().max(40), d: num, e: num, value: num }))
    .max(80)
    .default([]),
  strength: z
    .array(z.object({ region: z.string().max(40), group: z.string().max(60), d: num, e: num }))
    .max(60)
    .default([]),
  tests: z
    .array(z.object({ key: z.string().max(40), d: testResult, e: testResult, notes: s.optional() }))
    .max(80)
    .default([]),
  perimetry: z.array(z.object({ site: z.string().max(80), d: num, e: num })).max(20).default([]),
  neuro: z.object({ sensibility: s, reflexes: s, notes: s }).partial().default({}),
  respiratory: z
    .object({ pattern: s, auscultation: s, cough: s, secretion: s, expansibility: s, oxygen: s, notes: s })
    .partial()
    .default({}),
  functional: z.object({ notes: s }).partial().default({}),
  dischargeReason: s.optional(),
});

export type AssessmentData = z.infer<typeof assessmentDataSchema>;

export const goalsSchema = z
  .array(z.object({ text: z.string().trim().min(1).max(300), achieved: z.boolean().default(false) }))
  .max(20);
export type Goal = z.infer<typeof goalsSchema>[number];

/** Lê o JSON do banco tolerando versões antigas/campos faltando. */
export function readAssessmentData(raw: unknown): AssessmentData {
  const r = assessmentDataSchema.safeParse(raw ?? {});
  return r.success ? r.data : assessmentDataSchema.parse({});
}

export function readGoals(raw: unknown): Goal[] {
  const r = goalsSchema.safeParse(raw ?? []);
  return r.success ? r.data : [];
}

export const KIND_LABEL = { INITIAL: 'Avaliação inicial', REASSESSMENT: 'Reavaliação', DISCHARGE: 'Alta' } as const;
