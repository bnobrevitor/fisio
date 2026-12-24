/**
 * Dados de DEMONSTRAÇÃO para desenvolvimento local. Apaga tudo antes.
 * Usuário/senha vêm de SEED_EMAIL/SEED_PASSWORD no .env. Recusa rodar fora do banco local.
 */
import { randomBytes } from 'node:crypto';

import { PrismaClient } from '@prisma/client';
import { hash } from 'bcryptjs';

import type { AssessmentData } from '../src/lib/clinical/assessment';
import { scoreScale } from '../src/lib/clinical/scales';
import { splitInstallments } from '../src/lib/domain';
import { addDaysISO, dateOnly, localToUtc, todayISO } from '../src/lib/time';

const db = new PrismaClient();
const today = todayISO();
const day = (n: number) => addDaysISO(today, n);

async function main() {
  if (process.env.NODE_ENV === 'production' || !process.env.DATABASE_URL?.includes('localhost'))
    throw new Error('Seed só roda no banco local.');
  const email = process.env.SEED_EMAIL;
  const password = process.env.SEED_PASSWORD;
  if (!email || !password) throw new Error('Defina SEED_EMAIL e SEED_PASSWORD no .env');

  await db.$transaction([
    db.evolutionVersion.deleteMany(),
    db.evolution.deleteMany(),
    db.charge.deleteMany(),
    db.session.deleteMany(),
    db.package.deleteMany(),
    db.scaleResult.deleteMany(),
    db.assessment.deleteMany(),
    db.homeProgram.deleteMany(),
    db.document.deleteMany(),
    db.expense.deleteMany(),
    db.patient.deleteMany(),
    db.user.deleteMany(),
    db.settings.deleteMany(),
  ]);

  await db.user.create({ data: { email, name: 'Fisio Demo', passwordHash: await hash(password, 12) } });
  await db.settings.create({
    data: {
      id: 1,
      therapistName: 'Fisio Demo',
      therapistCpf: '52998224725',
      crefito: '123456-F',
      clinicName: 'Clínica Movimento',
      clinicPhone: '(11) 3333-4444',
      clinicAddress: 'São Paulo/SP',
      defaultPriceCents: 15000,
    },
  });

  // ── Ana: ombro, pacote de 10, 6 sessões feitas, SPADI e EVA melhorando ──
  const ana = await db.patient.create({
    data: {
      name: 'Ana Souza',
      cpf: '52998224725',
      phone: '(11) 98888-1111',
      birthDate: dateOnly('1985-04-12'),
      sex: 'F',
      occupation: 'Professora',
      referredBy: 'Dr. Paulo (ortopedista)',
      emergencyContact: 'Marcos (marido) (11) 97777-0000',
    },
  });
  const anaData: AssessmentData = {
    anamnese: {
      hda: 'Dor no ombro direito há 2 meses, iniciada após treino de musculação (desenvolvimento com halteres). Piora ao elevar o braço e à noite ao deitar sobre o lado.',
      hpp: 'Hipotireoidismo controlado.',
      medications: 'Levotiroxina 50 mcg; dipirona se dor.',
      surgeries: 'Nenhuma.',
      exams: 'USG ombro D: tendinopatia do supraespinhal sem rotura.',
      habits: 'Musculação 3x/semana (suspensa).',
      expectations: 'Voltar a treinar e escrever no quadro sem dor.',
    },
    redFlags: [],
    bodyChart: [{ region: 'f:ombro_d', intensity: 7, types: ['Pontada'] }],
    vitals: { bp: '120/80', hr: '72', rr: '', spo2: '', temp: '', weight: '64', height: '1,65' },
    inspection: { posture: 'Leve protração de ombros.', edema: 'Ausente', palpation: 'Dor à palpação do tubérculo maior D.' },
    rom: [
      { joint: 'ombro', mov: 'flex', d: 140, e: 175, value: null },
      { joint: 'ombro', mov: 'abd', d: 110, e: 178, value: null },
      { joint: 'ombro', mov: 'rot_ext', d: 60, e: 90, value: null },
    ],
    strength: [
      { region: 'Ombro', group: 'Abdutores', d: 3, e: 5 },
      { region: 'Ombro', group: 'Rotadores externos', d: 4, e: 5 },
    ],
    tests: [
      { key: 'neer', d: 'POS', e: 'NEG', notes: '' },
      { key: 'hawkins', d: 'POS', e: 'NEG', notes: '' },
      { key: 'jobe', d: 'POS', e: 'NEG', notes: 'Dor sem fraqueza importante' },
    ],
    perimetry: [],
    neuro: {},
    respiratory: { pattern: '', auscultation: '', cough: '', secretion: '', expansibility: '', oxygen: '', notes: '' },
    functional: { notes: 'Dificuldade para pentear o cabelo e alcançar prateleiras altas.' },
    dischargeReason: '',
  };
  await db.assessment.create({
    data: {
      patientId: ana.id,
      kind: 'INITIAL',
      template: 'ORTHO',
      date: dateOnly(day(-28)),
      chiefComplaint: 'Dor no ombro direito ao elevar o braço',
      medicalDiagnosis: 'Tendinopatia do supraespinhal D (M75.1)',
      diagnosis: 'Dor e limitação de flexão/abdução do ombro D com fraqueza de abdutores, limitando atividades acima da cabeça',
      prognosis: 'Bom; previsão de 10 a 12 sessões.',
      plan: 'Analgesia, mobilização articular, fortalecimento progressivo de manguito e estabilizadores escapulares. 2x/semana.',
      goals: [
        { text: 'Reduzir dor para ≤ 3/10 em 4 semanas', achieved: true },
        { text: 'Flexão de ombro D ≥ 170°', achieved: false },
        { text: 'Voltar à musculação sem dor', achieved: false },
      ],
      data: anaData,
    },
  });
  const spadi = [
    [8, 9, 8, 7, 6, 7, 8, 6, 5, 7, 6, 4, 5],
    [5, 6, 5, 5, 4, 4, 5, 4, 3, 4, 4, 2, 3],
    [3, 3, 2, 3, 2, 2, 3, 2, 1, 2, 2, 1, 1],
  ];
  for (const [i, items] of spadi.entries()) {
    const answers = { items };
    await db.scaleResult.create({
      data: { patientId: ana.id, scale: 'spadi', date: dateOnly(day(-28 + i * 12)), answers, score: scoreScale('spadi', answers) },
    });
  }
  const purchased = dateOnly(day(-28));
  const pkg = await db.package.create({ data: { patientId: ana.id, totalSessions: 10, priceCents: 60000, purchasedAt: purchased } });
  await db.charge.createMany({
    data: splitInstallments(60000, 3, purchased).map((i, idx) => ({
      ...i,
      patientId: ana.id,
      packageId: pkg.id,
      ...(idx === 0 ? { paidAt: purchased, paymentMethod: 'PIX' as const } : {}),
    })),
  });
  const anaEvol = [
    { d: -26, pain: 7, s: 'Dor 7/10, piora à noite.', a: 'Dor intensa, tolerou bem a mobilização.', proc: ['TENS', 'Mobilização articular', 'Cinesioterapia ativa-assistida'] },
    { d: -23, pain: 6, s: 'Dormiu melhor.', a: 'Ganho de 10° de flexão.', proc: ['TENS', 'Mobilização articular', 'Cinesioterapia ativa-assistida'] },
    { d: -19, pain: 5, s: 'Consegue pentear o cabelo com dor leve.', a: 'Iniciado fortalecimento isométrico.', proc: ['Laser', 'Mobilização articular', 'Fortalecimento'] },
    { d: -16, pain: 4, s: 'Sem dor noturna.', a: 'Boa evolução.', proc: ['Laser', 'Fortalecimento', 'Estabilização escapular'] },
    { d: -12, pain: 3, s: 'Dor só ao fim do dia.', a: 'Progredida carga da faixa.', proc: ['Fortalecimento', 'Estabilização escapular'] },
    { d: -9, pain: 2, s: 'Voltou a escrever no quadro.', a: 'Flexão 165°.', proc: ['Fortalecimento', 'Estabilização escapular', 'Treino funcional'] },
  ];
  for (const e of anaEvol) {
    const s = await db.session.create({
      data: { patientId: ana.id, packageId: pkg.id, startsAt: localToUtc(day(e.d), '09:00'), durationMinutes: 50, status: 'DONE' },
    });
    await db.evolution.create({
      data: {
        sessionId: s.id,
        painLevel: e.pain,
        subjective: e.s,
        objective: '',
        procedures: e.proc,
        exercises: 'Rotação externa com faixa 3x12; escalada na parede 2x10',
        analysis: e.a,
        plan: 'Manter conduta e progredir carga.',
      },
    });
  }
  // Uma falta e as próximas sessões (hoje e seguintes).
  await db.session.create({ data: { patientId: ana.id, packageId: pkg.id, startsAt: localToUtc(day(-5), '09:00'), durationMinutes: 50, status: 'NO_SHOW' } });
  for (const d of [0, 2, 7])
    await db.session.create({
      data: { patientId: ana.id, packageId: pkg.id, startsAt: localToUtc(day(d), '09:00'), durationMinutes: 50, confirmedAt: d === 0 ? new Date() : null },
    });
  await db.homeProgram.create({
    data: {
      patientId: ana.id,
      title: 'Exercícios para casa — ombro',
      notes: 'Faça em dias alternados. Pare se a dor passar de 5/10.',
      token: randomBytes(24).toString('base64url'),
      items: [
        { key: 'ombro_pendular', name: 'Pendular de Codman', sets: '2', reps: '1 min', hold: '', frequency: '1x ao dia', notes: '' },
        { key: 'ombro_re_faixa', name: 'Rotação externa com faixa elástica', sets: '3', reps: '12', hold: '', frequency: '3x por semana', notes: 'Faixa amarela' },
        { key: 'escap_retracao', name: 'Retração escapular', sets: '3', reps: '10', hold: '5 s', frequency: '1x ao dia', notes: '' },
      ],
    },
  });
  await db.document.create({
    data: {
      patientId: ana.id,
      kind: 'CONSENT',
      title: 'Termo de consentimento livre e esclarecido',
      body: 'Termo assinado na avaliação inicial.',
      issuedAt: dateOnly(day(-28)),
    },
  });

  // ── Carlos: lombalgia, avulsas, ODI; aniversário daqui a 3 dias ──
  const carlos = await db.patient.create({
    data: { name: 'Carlos Pereira', cpf: '11144477735', phone: '(11) 96666-3333', birthDate: dateOnly(`1972-${day(3).slice(5)}`), sex: 'M', occupation: 'Motorista' },
  });
  await db.assessment.create({
    data: {
      patientId: carlos.id,
      kind: 'INITIAL',
      template: 'SPINE',
      date: dateOnly(day(-10)),
      chiefComplaint: 'Dor lombar que irradia para a perna esquerda',
      medicalDiagnosis: 'Lombociatalgia E',
      diagnosis: 'Dor lombar com irradiação para MIE, limitação de flexão de tronco e intolerância a permanecer sentado',
      prognosis: 'Reservado; reavaliar em 4 semanas.',
      plan: 'Educação em dor, McKenzie, estabilização lombar, neuromobilização.',
      goals: [{ text: 'Tolerar 1 h dirigindo sem dor', achieved: false }],
      data: {
        ...anaData,
        anamnese: { ...anaData.anamnese, hda: 'Dor lombar há 3 semanas após carregar peso.', hpp: '', medications: '', exams: 'Sem exames.', habits: '', expectations: 'Voltar a trabalhar.' },
        bodyChart: [
          { region: 'b:lombar', intensity: 6, types: ['Queimação'] },
          { region: 'b:coxa_e', intensity: 4, types: ['Formigamento'] },
        ],
        rom: [{ joint: 'toracolombar', mov: 'flex', d: null, e: null, value: 45 }],
        strength: [],
        tests: [{ key: 'slr', d: 'NEG', e: 'POS', notes: 'Positivo a 50°' }],
        functional: { notes: '' },
      } satisfies AssessmentData,
    },
  });
  const odi = { items: [3, 2, 3, 2, 4, 2, 2, 1, 2, 3] };
  await db.scaleResult.create({ data: { patientId: carlos.id, scale: 'odi', date: dateOnly(day(-10)), answers: odi, score: scoreScale('odi', odi) } });
  const done = await db.session.create({
    data: { patientId: carlos.id, startsAt: localToUtc(day(-3), '17:00'), durationMinutes: 50, priceCents: 15000, status: 'DONE' },
  });
  await db.charge.create({ data: { patientId: carlos.id, sessionId: done.id, amountCents: 15000, dueDate: dateOnly(day(-3)) } });
  // Passada sem desfecho, para aparecer nas pendências.
  await db.session.create({ data: { patientId: carlos.id, startsAt: localToUtc(day(-1), '17:00'), durationMinutes: 50, priceCents: 15000 } });
  await db.session.createMany({
    data: [0, 2].map((d) => ({ patientId: carlos.id, startsAt: localToUtc(day(d), '09:00'), durationMinutes: 50, priceCents: 15000 })),
  });

  // ── Dona Lurdes: geriatria, Berg/TUG ──
  const lurdes = await db.patient.create({
    data: { name: 'Lurdes Almeida', cpf: '39053344705', phone: '(11) 95555-4444', birthDate: dateOnly('1946-02-20'), sex: 'F', guardianName: 'Rita Almeida (filha)' },
  });
  for (const [i, [berg, tug]] of [[38, 18.5], [44, 14.2]].entries()) {
    const d = dateOnly(day(-40 + i * 30));
    await db.scaleResult.create({ data: { patientId: lurdes.id, scale: 'berg', date: d, answers: { value: berg }, score: berg } });
    await db.scaleResult.create({ data: { patientId: lurdes.id, scale: 'tug', date: d, answers: { value: tug }, score: tug } });
  }
  await db.session.create({ data: { patientId: lurdes.id, startsAt: localToUtc(day(1), '14:00'), durationMinutes: 50, priceCents: 15000 } });

  // Paciente sem retorno há mais de 30 dias.
  const joao = await db.patient.create({ data: { name: 'João Santos', cpf: '86288366757', phone: '(11) 94444-5555' } });
  await db.session.create({ data: { patientId: joao.id, startsAt: localToUtc(day(-45), '11:00'), durationMinutes: 50, priceCents: 15000, status: 'DONE' } });

  // Despesas dos últimos meses (para o gráfico).
  for (let m = 0; m < 6; m++) {
    const d = dateOnly(day(-m * 30));
    await db.expense.createMany({
      data: [
        { date: d, description: 'Aluguel da sala', category: 'Aluguel', amountCents: 120000 },
        { date: d, description: 'Internet', category: 'Contas (água, luz, internet)', amountCents: 12000 },
      ],
    });
  }

  console.log('Seed pronto.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
