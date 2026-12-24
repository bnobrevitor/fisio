// Catálogos clínicos fixos. Valores de referência de ADM: AAOS (graus).

export type Side = 'D' | 'E';

export type Movement = { key: string; label: string; normal: number };
export type Joint = { key: string; label: string; bilateral: boolean; movements: Movement[] };

export const JOINTS: Joint[] = [
  {
    key: 'cervical',
    label: 'Coluna cervical',
    bilateral: false,
    movements: [
      { key: 'flex', label: 'Flexão', normal: 45 },
      { key: 'ext', label: 'Extensão', normal: 45 },
      { key: 'incl_d', label: 'Inclinação D', normal: 45 },
      { key: 'incl_e', label: 'Inclinação E', normal: 45 },
      { key: 'rot_d', label: 'Rotação D', normal: 60 },
      { key: 'rot_e', label: 'Rotação E', normal: 60 },
    ],
  },
  {
    key: 'toracolombar',
    label: 'Coluna toracolombar',
    bilateral: false,
    movements: [
      { key: 'flex', label: 'Flexão', normal: 80 },
      { key: 'ext', label: 'Extensão', normal: 25 },
      { key: 'incl_d', label: 'Inclinação D', normal: 35 },
      { key: 'incl_e', label: 'Inclinação E', normal: 35 },
      { key: 'rot_d', label: 'Rotação D', normal: 45 },
      { key: 'rot_e', label: 'Rotação E', normal: 45 },
    ],
  },
  {
    key: 'ombro',
    label: 'Ombro',
    bilateral: true,
    movements: [
      { key: 'flex', label: 'Flexão', normal: 180 },
      { key: 'ext', label: 'Extensão', normal: 60 },
      { key: 'abd', label: 'Abdução', normal: 180 },
      { key: 'rot_int', label: 'Rotação interna', normal: 70 },
      { key: 'rot_ext', label: 'Rotação externa', normal: 90 },
    ],
  },
  {
    key: 'cotovelo',
    label: 'Cotovelo / antebraço',
    bilateral: true,
    movements: [
      { key: 'flex', label: 'Flexão', normal: 150 },
      { key: 'pron', label: 'Pronação', normal: 80 },
      { key: 'sup', label: 'Supinação', normal: 80 },
    ],
  },
  {
    key: 'punho',
    label: 'Punho',
    bilateral: true,
    movements: [
      { key: 'flex', label: 'Flexão', normal: 80 },
      { key: 'ext', label: 'Extensão', normal: 70 },
      { key: 'desv_rad', label: 'Desvio radial', normal: 20 },
      { key: 'desv_uln', label: 'Desvio ulnar', normal: 30 },
    ],
  },
  {
    key: 'quadril',
    label: 'Quadril',
    bilateral: true,
    movements: [
      { key: 'flex', label: 'Flexão', normal: 120 },
      { key: 'ext', label: 'Extensão', normal: 30 },
      { key: 'abd', label: 'Abdução', normal: 45 },
      { key: 'adu', label: 'Adução', normal: 30 },
      { key: 'rot_int', label: 'Rotação interna', normal: 45 },
      { key: 'rot_ext', label: 'Rotação externa', normal: 45 },
    ],
  },
  {
    key: 'joelho',
    label: 'Joelho',
    bilateral: true,
    movements: [
      { key: 'flex', label: 'Flexão', normal: 135 },
      { key: 'ext', label: 'Extensão (déficit)', normal: 0 },
    ],
  },
  {
    key: 'tornozelo',
    label: 'Tornozelo',
    bilateral: true,
    movements: [
      { key: 'dorsi', label: 'Dorsiflexão', normal: 20 },
      { key: 'plant', label: 'Plantiflexão', normal: 50 },
      { key: 'inv', label: 'Inversão', normal: 35 },
      { key: 'ever', label: 'Eversão', normal: 15 },
    ],
  },
];

/** % da ADM normal atingida (null se não dá para calcular). Extensão de joelho (normal 0) não tem %. */
export function romPercent(value: number | null | undefined, normal: number): number | null {
  if (value == null || !Number.isFinite(value) || normal <= 0) return null;
  return Math.round((value / normal) * 100);
}

/** Grupos musculares para teste de força (escala MRC/Oxford 0–5). */
export const MUSCLE_GROUPS: { region: string; groups: string[] }[] = [
  { region: 'Ombro', groups: ['Flexores', 'Extensores', 'Abdutores', 'Rotadores internos', 'Rotadores externos'] },
  { region: 'Cotovelo', groups: ['Flexores', 'Extensores'] },
  { region: 'Punho/mão', groups: ['Flexores de punho', 'Extensores de punho', 'Preensão'] },
  { region: 'Tronco', groups: ['Flexores (abdominais)', 'Extensores (paravertebrais)'] },
  { region: 'Quadril', groups: ['Flexores', 'Extensores', 'Abdutores', 'Adutores', 'Rotadores externos'] },
  { region: 'Joelho', groups: ['Flexores (isquiotibiais)', 'Extensores (quadríceps)'] },
  { region: 'Tornozelo', groups: ['Dorsiflexores', 'Plantiflexores', 'Inversores', 'Eversores'] },
];

export const MRC_LABELS = [
  '0 – sem contração',
  '1 – contração sem movimento',
  '2 – movimento sem gravidade',
  '3 – vence a gravidade',
  '4 – vence alguma resistência',
  '5 – força normal',
];

/** Testes especiais ortopédicos por região. */
export const SPECIAL_TESTS: { region: string; tests: { key: string; name: string; hint: string }[] }[] = [
  {
    region: 'Ombro',
    tests: [
      { key: 'neer', name: 'Neer', hint: 'Impacto subacromial' },
      { key: 'hawkins', name: 'Hawkins-Kennedy', hint: 'Impacto subacromial' },
      { key: 'jobe', name: 'Jobe (empty can)', hint: 'Supraespinhal' },
      { key: 'patte', name: 'Patte', hint: 'Infraespinhal' },
      { key: 'gerber', name: 'Gerber (lift-off)', hint: 'Subescapular' },
      { key: 'speed', name: 'Speed', hint: 'Cabeça longa do bíceps' },
      { key: 'yergason', name: 'Yergason', hint: 'Bíceps / ligamento transverso' },
      { key: 'drop_arm', name: 'Queda do braço', hint: 'Ruptura do manguito' },
      { key: 'apreensao', name: 'Apreensão', hint: 'Instabilidade anterior' },
    ],
  },
  {
    region: 'Cotovelo / punho / mão',
    tests: [
      { key: 'cozen', name: 'Cozen', hint: 'Epicondilite lateral' },
      { key: 'mill', name: 'Mill', hint: 'Epicondilite lateral' },
      { key: 'golfista', name: 'Epicondilite medial', hint: 'Epicondilite medial' },
      { key: 'phalen', name: 'Phalen', hint: 'Túnel do carpo' },
      { key: 'tinel', name: 'Tinel', hint: 'Compressão nervosa' },
      { key: 'finkelstein', name: 'Finkelstein', hint: 'De Quervain' },
    ],
  },
  {
    region: 'Coluna cervical',
    tests: [
      { key: 'spurling', name: 'Spurling', hint: 'Radiculopatia cervical' },
      { key: 'distracao', name: 'Distração cervical', hint: 'Alívio radicular' },
      { key: 'ultt', name: 'Tensão neural MS (ULTT)', hint: 'Mecanossensibilidade neural' },
    ],
  },
  {
    region: 'Coluna lombar / sacroilíaca',
    tests: [
      { key: 'slr', name: 'Lasègue (SLR)', hint: 'Radiculopatia lombar' },
      { key: 'slump', name: 'Slump', hint: 'Tensão neural' },
      { key: 'faber', name: 'Patrick (FABER)', hint: 'Quadril / sacroilíaca' },
      { key: 'gaenslen', name: 'Gaenslen', hint: 'Sacroilíaca' },
      { key: 'prone_instab', name: 'Instabilidade em prono', hint: 'Instabilidade lombar' },
    ],
  },
  {
    region: 'Quadril',
    tests: [
      { key: 'thomas', name: 'Thomas', hint: 'Encurtamento de flexores' },
      { key: 'ober', name: 'Ober', hint: 'Trato iliotibial' },
      { key: 'trendelenburg', name: 'Trendelenburg', hint: 'Glúteo médio' },
      { key: 'fadir', name: 'FADIR', hint: 'Impacto femoroacetabular' },
    ],
  },
  {
    region: 'Joelho',
    tests: [
      { key: 'lachman', name: 'Lachman', hint: 'LCA' },
      { key: 'gaveta_ant', name: 'Gaveta anterior', hint: 'LCA' },
      { key: 'gaveta_post', name: 'Gaveta posterior', hint: 'LCP' },
      { key: 'mcmurray', name: 'McMurray', hint: 'Menisco' },
      { key: 'apley', name: 'Apley', hint: 'Menisco' },
      { key: 'valgo', name: 'Estresse em valgo', hint: 'LCM' },
      { key: 'varo', name: 'Estresse em varo', hint: 'LCL' },
      { key: 'clarke', name: 'Clarke', hint: 'Femoropatelar' },
    ],
  },
  {
    region: 'Tornozelo / pé',
    tests: [
      { key: 'gaveta_tornozelo', name: 'Gaveta anterior do tornozelo', hint: 'LTFA' },
      { key: 'inclinacao_talar', name: 'Inclinação talar', hint: 'Ligamento calcaneofibular' },
      { key: 'thompson', name: 'Thompson', hint: 'Tendão calcâneo' },
    ],
  },
];

export const TEST_RESULTS = { NT: 'Não testado', NEG: 'Negativo', POS: 'Positivo' } as const;
export type TestResult = keyof typeof TEST_RESULTS;

/** Bandeiras vermelhas (triagem de condições graves). */
export const RED_FLAGS = [
  'Perda de peso inexplicada',
  'Febre ou sinais de infecção',
  'Histórico de câncer',
  'Dor noturna que não alivia com posição',
  'Trauma significativo recente',
  'Alteração de controle de esfíncteres',
  'Anestesia em sela',
  'Déficit neurológico progressivo',
  'Uso prolongado de corticoide',
];

/** Condutas mais comuns (chips na evolução). */
export const PROCEDURES = [
  'Cinesioterapia',
  'Fortalecimento',
  'Alongamento',
  'Terapia manual',
  'Mobilização articular',
  'Liberação miofascial',
  'Propriocepção',
  'Treino de equilíbrio',
  'Treino de marcha',
  'Treino funcional',
  'Pilates',
  'Reeducação postural',
  'TENS',
  'FES',
  'Ultrassom',
  'Laser',
  'Ondas curtas',
  'Crioterapia',
  'Termoterapia',
  'Kinesio taping',
  'Agulhamento seco',
  'Exercícios respiratórios',
  'Incentivador respiratório',
  'Higiene brônquica',
  'Orientações',
];

/** Regiões do mapa corporal (silhueta em components/body-chart.tsx). */
export const PAIN_TYPES = ['Pontada', 'Queimação', 'Peso', 'Formigamento', 'Latejante', 'Choque', 'Rigidez'];

export const TEMPLATES = {
  ORTHO: 'Ortopedia / trauma',
  SPINE: 'Coluna / dor',
  RESP: 'Respiratória / geriatria',
  GENERAL: 'Geral',
} as const;
export type TemplateKey = keyof typeof TEMPLATES;

/** Seções que cada modelo de avaliação mostra (todas existem no dado; o modelo só filtra a tela). */
export const TEMPLATE_SECTIONS: Record<TemplateKey, string[]> = {
  ORTHO: ['anamnese', 'redflags', 'bodychart', 'vitals', 'inspection', 'rom', 'strength', 'tests', 'perimetry', 'scales'],
  SPINE: ['anamnese', 'redflags', 'bodychart', 'vitals', 'inspection', 'rom', 'strength', 'tests', 'neuro', 'scales'],
  RESP: ['anamnese', 'vitals', 'respiratory', 'functional', 'strength', 'scales'],
  GENERAL: ['anamnese', 'redflags', 'bodychart', 'vitals', 'inspection', 'rom', 'strength', 'tests', 'functional', 'scales'],
};
