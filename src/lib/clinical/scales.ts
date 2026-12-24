// Escalas e testes funcionais com cálculo automático.
// Questionários protegidos por direitos autorais (Oswestry, NDI, QuickDASH, LEFS, SPADI, Berg)
// aparecem só com o NOME de cada item: o fisio aplica a versão oficial validada e lança as notas.
// MCID (mínima diferença clinicamente importante): valores de referência de revisões; variam por população.

export type ScaleItem = { label: string; min: number; max: number };

export type ScaleDef = {
  key: string;
  name: string;
  description: string;
  kind: 'items' | 'single' | 'bilateral';
  items?: ScaleItem[];
  /** Para 'single' / 'bilateral'. */
  input?: { min: number; max: number; step?: number; unit: string };
  /** Faixa do escore final. */
  range: [number, number];
  unit: string;
  higherIsBetter: boolean;
  mcid: number | null;
  /** Mínimo de itens respondidos para o escore valer. */
  minAnswered?: number;
  score: (answers: Answers) => number;
  interpret: (score: number) => string;
};

/** items: nota por item (null = não respondido). value: valor único. d/e: lados. */
export type Answers = { items?: (number | null)[]; value?: number; d?: number; e?: number };

const range = (label: string, min: number, max: number): ScaleItem => ({ label, min, max });

function answered(def: ScaleDef, a: Answers): number[] {
  const items = def.items ?? [];
  const vals = (a.items ?? []).slice(0, items.length);
  const out: number[] = [];
  vals.forEach((v, i) => {
    if (v == null) return;
    const it = items[i];
    if (!Number.isFinite(v) || v < it.min || v > it.max) throw new Error(`Item "${it.label}" fora da faixa`);
    out.push(v);
  });
  const min = def.minAnswered ?? items.length;
  if (out.length < min) throw new Error(`Responda pelo menos ${min} de ${items.length} itens`);
  return out;
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const round1 = (n: number) => Math.round(n * 10) / 10;

function single(def: ScaleDef, a: Answers): number {
  const v = a.value;
  const i = def.input!;
  if (v == null || !Number.isFinite(v) || v < i.min || v > i.max) throw new Error(`Valor entre ${i.min} e ${i.max}`);
  return v;
}

function percentOfMax(def: ScaleDef, a: Answers): number {
  const vals = answered(def, a);
  const max = (def.items ?? [])[0].max;
  return round1((sum(vals) / (max * vals.length)) * 100);
}

const sections0to5 = (labels: string[]) => labels.map((l) => range(l, 0, 5));

export const SCALES: ScaleDef[] = [
  {
    key: 'eva',
    name: 'EVA / END — dor',
    description: 'Escala visual/numérica de dor, 0 (sem dor) a 10 (pior dor imaginável).',
    kind: 'single',
    input: { min: 0, max: 10, unit: '' },
    range: [0, 10],
    unit: '/10',
    higherIsBetter: false,
    mcid: 2,
    score: (a) => single(SCALES_BY_KEY.eva, a),
    interpret: (s) => (s === 0 ? 'Sem dor' : s <= 3 ? 'Dor leve' : s <= 6 ? 'Dor moderada' : 'Dor intensa'),
  },
  {
    key: 'odi',
    name: 'Oswestry (ODI)',
    description: 'Incapacidade por dor lombar. 10 seções, nota 0–5 cada.',
    kind: 'items',
    items: sections0to5([
      'Intensidade da dor',
      'Cuidados pessoais',
      'Levantar objetos',
      'Andar',
      'Sentar',
      'Ficar em pé',
      'Dormir',
      'Vida sexual',
      'Vida social',
      'Viajar',
    ]),
    minAnswered: 8,
    range: [0, 100],
    unit: '%',
    higherIsBetter: false,
    mcid: 10,
    score: (a) => percentOfMax(SCALES_BY_KEY.odi, a),
    interpret: (s) =>
      s <= 20 ? 'Incapacidade mínima' : s <= 40 ? 'Moderada' : s <= 60 ? 'Intensa' : s <= 80 ? 'Invalidez' : 'Restrito ao leito',
  },
  {
    key: 'ndi',
    name: 'Neck Disability Index (NDI)',
    description: 'Incapacidade por dor cervical. 10 seções, nota 0–5 cada.',
    kind: 'items',
    items: sections0to5([
      'Intensidade da dor',
      'Cuidados pessoais',
      'Levantar objetos',
      'Leitura',
      'Dor de cabeça',
      'Concentração',
      'Trabalho',
      'Dirigir',
      'Dormir',
      'Lazer',
    ]),
    minAnswered: 8,
    range: [0, 100],
    unit: '%',
    higherIsBetter: false,
    mcid: 19,
    score: (a) => percentOfMax(SCALES_BY_KEY.ndi, a),
    interpret: (s) => (s < 10 ? 'Sem incapacidade' : s < 30 ? 'Leve' : s < 50 ? 'Moderada' : s < 70 ? 'Grave' : 'Completa'),
  },
  {
    key: 'quickdash',
    name: 'QuickDASH',
    description: 'Função do membro superior. 11 itens, nota 1 (sem dificuldade) a 5 (incapaz).',
    kind: 'items',
    items: [
      'Abrir pote apertado',
      'Tarefas domésticas pesadas',
      'Carregar sacola ou maleta',
      'Lavar as costas',
      'Cortar alimento com faca',
      'Lazer com força no braço',
      'Interferência na vida social',
      'Limitação no trabalho/atividades',
      'Dor no braço, ombro ou mão',
      'Formigamento',
      'Dificuldade para dormir',
    ].map((l) => range(l, 1, 5)),
    minAnswered: 10,
    range: [0, 100],
    unit: '',
    higherIsBetter: false,
    mcid: 8,
    score: (a) => {
      const v = answered(SCALES_BY_KEY.quickdash, a);
      return round1((sum(v) / v.length - 1) * 25);
    },
    interpret: (s) => (s <= 20 ? 'Função boa' : s <= 40 ? 'Limitação leve' : s <= 60 ? 'Moderada' : 'Grave'),
  },
  {
    key: 'lefs',
    name: 'LEFS — membro inferior',
    description: 'Função do membro inferior. 20 itens, nota 0 (incapaz) a 4 (sem dificuldade).',
    kind: 'items',
    items: [
      'Trabalho / atividades habituais',
      'Hobbies e esportes',
      'Entrar e sair do banho',
      'Andar entre cômodos',
      'Calçar sapatos e meias',
      'Agachar',
      'Levantar objeto do chão',
      'Tarefas leves em casa',
      'Tarefas pesadas em casa',
      'Entrar e sair do carro',
      'Andar 2 quarteirões',
      'Andar 1,5 km',
      'Subir/descer 10 degraus',
      'Ficar em pé 1 hora',
      'Ficar sentado 1 hora',
      'Correr em terreno plano',
      'Correr em terreno irregular',
      'Mudar de direção correndo',
      'Saltar',
      'Rolar na cama',
    ].map((l) => range(l, 0, 4)),
    range: [0, 80],
    unit: '/80',
    higherIsBetter: true,
    mcid: 9,
    score: (a) => sum(answered(SCALES_BY_KEY.lefs, a)),
    interpret: (s) => `${Math.round((s / 80) * 100)}% da função`,
  },
  {
    key: 'spadi',
    name: 'SPADI — ombro',
    description: 'Dor e incapacidade do ombro. 13 itens, nota 0–10 cada (5 de dor, 8 de função).',
    kind: 'items',
    items: [
      'Dor: no pior momento',
      'Dor: deitado sobre o lado afetado',
      'Dor: alcançar prateleira alta',
      'Dor: tocar a nuca',
      'Dor: empurrar com o braço afetado',
      'Função: lavar o cabelo',
      'Função: lavar as costas',
      'Função: vestir camiseta',
      'Função: vestir camisa de botão',
      'Função: vestir calça',
      'Função: pôr objeto em prateleira alta',
      'Função: carregar 4,5 kg',
      'Função: tirar algo do bolso de trás',
    ].map((l) => range(l, 0, 10)),
    minAnswered: 11,
    range: [0, 100],
    unit: '',
    higherIsBetter: false,
    mcid: 13,
    score: (a) => percentOfMax(SCALES_BY_KEY.spadi, a),
    interpret: (s) => (s <= 20 ? 'Leve' : s <= 50 ? 'Moderada' : 'Grave'),
  },
  {
    key: 'berg',
    name: 'Escala de Equilíbrio de Berg',
    description: 'Equilíbrio funcional. 14 tarefas, nota 0–4 cada.',
    kind: 'items',
    items: [
      'Sentado para em pé',
      'Em pé sem apoio',
      'Sentado sem apoio',
      'Em pé para sentado',
      'Transferências',
      'Em pé com olhos fechados',
      'Em pé com pés juntos',
      'Alcance à frente',
      'Pegar objeto do chão',
      'Virar para olhar para trás',
      'Girar 360°',
      'Pé alternado no degrau',
      'Em pé com um pé à frente',
      'Apoio em um pé',
    ].map((l) => range(l, 0, 4)),
    range: [0, 56],
    unit: '/56',
    higherIsBetter: true,
    mcid: null,
    score: (a) => sum(answered(SCALES_BY_KEY.berg, a)),
    interpret: (s) => (s < 45 ? 'Risco aumentado de queda' : 'Baixo risco de queda'),
  },
  {
    key: 'tug',
    name: 'Timed Up and Go (TUG)',
    description: 'Tempo para levantar, andar 3 m, voltar e sentar.',
    kind: 'single',
    input: { min: 0, max: 300, step: 0.1, unit: 's' },
    range: [0, 30],
    unit: 's',
    higherIsBetter: false,
    mcid: null,
    score: (a) => single(SCALES_BY_KEY.tug, a),
    interpret: (s) => (s < 10 ? 'Mobilidade normal' : s <= 13.5 ? 'Atenção' : 'Risco de queda'),
  },
  {
    key: 'sit_stand',
    name: 'Sentar e levantar 30 s',
    description: 'Número de repetições completas em 30 segundos, braços cruzados.',
    kind: 'single',
    input: { min: 0, max: 60, unit: 'rep' },
    range: [0, 30],
    unit: ' rep',
    higherIsBetter: true,
    mcid: null,
    score: (a) => single(SCALES_BY_KEY.sit_stand, a),
    interpret: (s) => (s < 8 ? 'Força de MMII reduzida' : s < 12 ? 'Abaixo do esperado para idosos' : 'Adequado'),
  },
  {
    key: 'grip',
    name: 'Força de preensão (dinamômetro)',
    description: 'Melhor de 3 tentativas em kg, cada lado. Escore = média dos lados.',
    kind: 'bilateral',
    input: { min: 0, max: 120, step: 0.5, unit: 'kg' },
    range: [0, 60],
    unit: ' kg',
    higherIsBetter: true,
    mcid: null,
    score: (a) => {
      const i = SCALES_BY_KEY.grip.input!;
      const sides = [a.d, a.e].filter((v): v is number => v != null && Number.isFinite(v));
      if (!sides.length) throw new Error('Informe pelo menos um lado');
      if (sides.some((v) => v < i.min || v > i.max)) throw new Error('Valor fora da faixa');
      return round1(sum(sides) / sides.length);
    },
    interpret: (s) => `${s} kg (média)`,
  },
  {
    key: 'borg',
    name: 'Borg modificada — dispneia',
    description: 'Falta de ar percebida, 0 (nenhuma) a 10 (máxima).',
    kind: 'single',
    input: { min: 0, max: 10, step: 0.5, unit: '' },
    range: [0, 10],
    unit: '/10',
    higherIsBetter: false,
    mcid: 1,
    score: (a) => single(SCALES_BY_KEY.borg, a),
    interpret: (s) => (s <= 2 ? 'Leve' : s <= 5 ? 'Moderada' : 'Intensa'),
  },
  {
    key: 'mmrc',
    name: 'mMRC — dispneia',
    description: 'Grau de dispneia nas atividades: 0 (só em esforço intenso) a 4 (ao se vestir / não sai de casa).',
    kind: 'single',
    input: { min: 0, max: 4, unit: '' },
    range: [0, 4],
    unit: '',
    higherIsBetter: false,
    mcid: 1,
    score: (a) => single(SCALES_BY_KEY.mmrc, a),
    interpret: (s) => ['Só em esforço intenso', 'Ao andar rápido/subir', 'Anda mais devagar', 'Para após ~100 m', 'Ao se vestir'][s] ?? '',
  },
];

export const SCALES_BY_KEY: Record<string, ScaleDef> = Object.fromEntries(SCALES.map((s) => [s.key, s]));

/** Escalas sugeridas por modelo de avaliação. */
export const SCALES_FOR_TEMPLATE: Record<string, string[]> = {
  ORTHO: ['eva', 'quickdash', 'lefs', 'spadi', 'grip'],
  SPINE: ['eva', 'odi', 'ndi'],
  RESP: ['borg', 'mmrc', 'tug', 'sit_stand', 'berg', 'grip'],
  GENERAL: ['eva', 'tug', 'sit_stand', 'grip'],
};

export function scoreScale(key: string, answers: Answers): number {
  const def = SCALES_BY_KEY[key];
  if (!def) throw new Error('Escala desconhecida');
  return def.score(answers);
}

/** Variação entre duas aplicações: melhora/piora e se passou da MCID. */
export function compareScores(def: ScaleDef, first: number, last: number) {
  const delta = round1(last - first);
  const better = def.higherIsBetter ? delta > 0 : delta < 0;
  const relevant = def.mcid != null && Math.abs(delta) >= def.mcid;
  return { delta, better: delta === 0 ? null : better, relevant };
}
