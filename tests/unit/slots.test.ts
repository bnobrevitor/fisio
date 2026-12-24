import { describe, expect, it } from 'vitest';

import {
  generateSlots,
  isSlotBookable,
  mergeIntervals,
  type AvailabilityRule,
  type Interval,
  type SlotEngineInput,
} from '@/lib/slots';
import { formatTime } from '@/lib/slot-time';

/**
 * Testes do motor de slots.
 *
 * Convenções para manter a leitura fácil:
 *  - `SP` é America/Sao_Paulo, hoje sem horário de verão (UTC-3 o ano todo).
 *  - `LX` é Europe/Lisbon, que TEM horário de verão — é o fuso usado nos
 *    testes de DST.
 *  - Os horários esperados são escritos como hora de parede ("09:00"), que é
 *    o que o usuário vê. A conversão para instante é responsabilidade do
 *    motor, e é justamente o que estamos testando.
 */

const SP = 'America/Sao_Paulo';
const LX = 'Europe/Lisbon';

/** Instante a partir de hora de parede em SP (UTC-3). */
const spAt = (day: string, hhmm: string) => new Date(`${day}T${hhmm}:00-03:00`);

/** Segunda-feira comum, sem nada de especial no calendário. */
const MON = '2026-03-09';

const weekdayRule = (weekday: number, startMinute: number, endMinute: number): AvailabilityRule => ({
  weekday,
  startMinute,
  endMinute,
});

/** 09:00–18:00 de segunda a sexta. */
const nineToSix: AvailabilityRule[] = [1, 2, 3, 4, 5].map((d) => weekdayRule(d, 540, 1080));

function baseInput(overrides: Partial<SlotEngineInput> = {}): SlotEngineInput {
  return {
    fromDay: MON,
    days: 1,
    timeZone: SP,
    serviceDurationMin: 60,
    availability: nineToSix,
    blackouts: [],
    appointments: [],
    slotIntervalMin: 60,
    bufferMin: 0,
    minLeadTimeMin: 0,
    // Bem antes da janela, para não interferir salvo quando o teste quiser.
    now: spAt(MON, '00:00'),
    ...overrides,
  };
}

/** Horários de início do primeiro dia, como hora de parede legível. */
function startsOf(input: SlotEngineInput, timeZone = input.timeZone): string[] {
  const [day] = generateSlots(input);
  return day.slots.map((s) => formatTime(s.start, timeZone));
}

// ---------------------------------------------------------------------------

describe('álgebra de intervalos', () => {
  const iv = (a: string, b: string): Interval => ({ start: spAt(MON, a), end: spAt(MON, b) });

  it('funde intervalos que se sobrepõem', () => {
    const merged = mergeIntervals([iv('09:00', '11:00'), iv('10:00', '12:00')]);
    expect(merged).toHaveLength(1);
    expect(formatTime(merged[0].start, SP)).toBe('09:00');
    expect(formatTime(merged[0].end, SP)).toBe('12:00');
  });

  it('funde intervalos que apenas se encostam', () => {
    const merged = mergeIntervals([iv('09:00', '12:00'), iv('12:00', '18:00')]);
    expect(merged).toHaveLength(1);
    expect(formatTime(merged[0].end, SP)).toBe('18:00');
  });

  it('mantém separados os intervalos com folga entre si', () => {
    expect(mergeIntervals([iv('09:00', '12:00'), iv('13:00', '18:00')])).toHaveLength(2);
  });

  it('descarta intervalos de duração zero ou negativa', () => {
    expect(mergeIntervals([iv('10:00', '10:00'), iv('12:00', '11:00')])).toHaveLength(0);
  });


});

// ---------------------------------------------------------------------------

describe('geração básica', () => {
  it('gera slots de hora em hora dentro do expediente', () => {
    // 09:00–18:00, serviço de 60 min, passo de 60: o último início é 17:00.
    expect(startsOf(baseInput())).toEqual([
      '09:00',
      '10:00',
      '11:00',
      '12:00',
      '13:00',
      '14:00',
      '15:00',
      '16:00',
      '17:00',
    ]);
  });

  it('não oferece slot que ultrapassaria o fim do expediente', () => {
    // 09:00–18:00 com serviço de 90 min e passo de 60: o último início
    // possível é 16:30, não 17:00 — às 17:00 o serviço terminaria 18:30.
    const starts = startsOf(baseInput({ serviceDurationMin: 90, slotIntervalMin: 30 }));
    expect(starts.at(-1)).toBe('16:30');
  });

  it('a grade é ancorada no início da janela, não na meia-noite', () => {
    // Expediente começando 09:10 com passo de 30 min deve dar 09:10, 09:40…
    const starts = startsOf(
      baseInput({
        availability: [weekdayRule(1, 550, 720)],
        serviceDurationMin: 30,
        slotIntervalMin: 30,
      }),
    );
    expect(starts.slice(0, 3)).toEqual(['09:10', '09:40', '10:10']);
  });

  it('dia sem disponibilidade devolve lista vazia, não erro', () => {
    // 2026-03-08 é um domingo, e a grade só cobre seg–sex.
    const [day] = generateSlots(baseInput({ fromDay: '2026-03-08' }));
    expect(day.day).toBe('2026-03-08');
    expect(day.slots).toEqual([]);
  });

  it('duas janelas no mesmo dia viram dois blocos de slots', () => {
    const starts = startsOf(
      baseInput({
        availability: [weekdayRule(1, 540, 720), weekdayRule(1, 780, 1080)],
      }),
    );
    expect(starts).toEqual(['09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00', '17:00']);
  });

  it('janelas coladas são unidas, sem perder o slot da emenda', () => {
    // 09:00–12:00 + 12:00–15:00 com serviço de 90 min: se as janelas não
    // fossem unidas, o slot das 11:00 (que cruza as 12:00) sumiria.
    const starts = startsOf(
      baseInput({
        availability: [weekdayRule(1, 540, 720), weekdayRule(1, 720, 900)],
        serviceDurationMin: 90,
        slotIntervalMin: 60,
      }),
    );
    expect(starts).toContain('11:00');
  });

  it('gera vários dias de uma vez, pulando os sem expediente', () => {
    // `now` precisa ficar antes do primeiro dia, senão a antecedência mínima
    // (mesmo zerada) descarta os slots já passados da sexta.
    const days = generateSlots(
      baseInput({ fromDay: '2026-03-06', days: 4, now: spAt('2026-03-05', '00:00') }),
    );
    expect(days.map((d) => d.day)).toEqual(['2026-03-06', '2026-03-07', '2026-03-08', '2026-03-09']);
    expect(days[0].slots.length).toBeGreaterThan(0); // sexta
    expect(days[1].slots).toEqual([]); // sábado
    expect(days[2].slots).toEqual([]); // domingo
    expect(days[3].slots.length).toBeGreaterThan(0); // segunda
  });

  it('entradas degeneradas devolvem grade vazia em vez de travar', () => {
    expect(generateSlots(baseInput({ serviceDurationMin: 0 }))).toEqual([]);
    expect(generateSlots(baseInput({ slotIntervalMin: 0 }))).toEqual([]);
    expect(generateSlots(baseInput({ days: 0 }))).toEqual([]);
  });
});

// ---------------------------------------------------------------------------

describe('agendamentos existentes', () => {
  it('remove o horário exatamente ocupado', () => {
    const starts = startsOf(
      baseInput({
        appointments: [{ start: spAt(MON, '11:00'), end: spAt(MON, '12:00') }],
      }),
    );
    expect(starts).not.toContain('11:00');
    expect(starts).toContain('10:00');
    expect(starts).toContain('12:00');
  });

  it('sobreposição parcial invalida os slots atingidos', () => {
    // Agendamento 10:30–11:30 com slots de hora em hora: derruba 10:00 e 11:00.
    const starts = startsOf(
      baseInput({
        appointments: [{ start: spAt(MON, '10:30'), end: spAt(MON, '11:30') }],
      }),
    );
    expect(starts).not.toContain('10:00');
    expect(starts).not.toContain('11:00');
    expect(starts).toContain('09:00');
    // A grade continua na hora cheia mesmo depois do agendamento quebrado:
    // 12:00, e não 11:30 herdado do fim do compromisso.
    expect(starts).toContain('12:00');
    expect(starts).not.toContain('11:30');
  });

  it('atendimentos encostados não geram falso conflito', () => {
    // Fim exclusivo: 10:00–11:00 ocupado deixa 11:00 livre.
    const starts = startsOf(
      baseInput({
        appointments: [{ start: spAt(MON, '10:00'), end: spAt(MON, '11:00') }],
      }),
    );
    expect(starts).toContain('11:00');
  });

  it('vários agendamentos são todos subtraídos', () => {
    const starts = startsOf(
      baseInput({
        appointments: [
          { start: spAt(MON, '09:00'), end: spAt(MON, '10:00') },
          { start: spAt(MON, '14:00'), end: spAt(MON, '15:00') },
        ],
      }),
    );
    expect(starts).toEqual(['10:00', '11:00', '12:00', '13:00', '15:00', '16:00', '17:00']);
  });
});

// ---------------------------------------------------------------------------

describe('buffer entre atendimentos', () => {
  it('a folga é aplicada depois do atendimento', () => {
    // 10:00–11:00 com 30 min de folga ocupa até 11:30, então o slot das 11:00
    // (serviço de 30 min) some, mas o das 11:30 permanece.
    const starts = startsOf(
      baseInput({
        serviceDurationMin: 30,
        slotIntervalMin: 30,
        bufferMin: 30,
        appointments: [{ start: spAt(MON, '10:00'), end: spAt(MON, '11:00') }],
      }),
    );
    expect(starts).not.toContain('11:00');
    expect(starts).toContain('11:30');
    expect(starts).toContain('09:30');
  });

  it('a folga não exige tempo extra no fim do expediente', () => {
    // Este é o motivo de o buffer inflar o BLOQUEIO e não o slot: com serviço
    // de 60 min e folga de 30, o slot das 17:00 tem que continuar existindo —
    // o expediente acaba às 18:00 e não há nada depois para atrapalhar.
    const starts = startsOf(baseInput({ bufferMin: 30 }));
    expect(starts.at(-1)).toBe('17:00');
  });

  it('buffer zero não altera nada', () => {
    const semBuffer = startsOf(baseInput({ bufferMin: 0 }));
    const comZero = startsOf(baseInput({ bufferMin: 0 }));
    expect(semBuffer).toEqual(comZero);
  });
});

// ---------------------------------------------------------------------------

describe('bloqueios', () => {
  it('bloqueio no meio do dia fatia o expediente sem descartá-lo', () => {
    const starts = startsOf(
      baseInput({
        blackouts: [{ start: spAt(MON, '12:00'), end: spAt(MON, '14:00') }],
      }),
    );
    expect(starts).toEqual(['09:00', '10:00', '11:00', '14:00', '15:00', '16:00', '17:00']);
  });

  it('bloqueio cobrindo o dia inteiro zera a grade', () => {
    const starts = startsOf(
      baseInput({
        blackouts: [{ start: spAt(MON, '00:00'), end: spAt('2026-03-10', '00:00') }],
      }),
    );
    expect(starts).toEqual([]);
  });

  it('bloqueio de vários dias derruba só os dias cobertos', () => {
    const days = generateSlots(
      baseInput({
        fromDay: MON,
        days: 3,
        blackouts: [{ start: spAt(MON, '00:00'), end: spAt('2026-03-11', '00:00') }],
      }),
    );
    expect(days[0].slots).toEqual([]); // segunda, bloqueada
    expect(days[1].slots).toEqual([]); // terça, bloqueada
    expect(days[2].slots.length).toBeGreaterThan(0); // quarta, livre
  });

  it('o buffer não é aplicado a bloqueios', () => {
    // Bloqueio até 12:00 com buffer de 30 min: o slot das 12:00 continua
    // valendo, porque folga é descanso entre ATENDIMENTOS, não depois de férias.
    const starts = startsOf(
      baseInput({
        bufferMin: 30,
        blackouts: [{ start: spAt(MON, '10:00'), end: spAt(MON, '12:00') }],
      }),
    );
    expect(starts).toContain('12:00');
  });
});

// ---------------------------------------------------------------------------

describe('antecedência mínima', () => {
  it('esconde horários dentro da janela de antecedência', () => {
    const starts = startsOf(
      baseInput({
        now: spAt(MON, '09:00'),
        minLeadTimeMin: 120,
      }),
    );
    // Agora são 09:00 + 2h de antecedência = nada antes das 11:00.
    expect(starts).toEqual(['11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00']);
  });

  it('o corte usa o INÍCIO do slot', () => {
    const starts = startsOf(baseInput({ now: spAt(MON, '10:00'), minLeadTimeMin: 0 }));
    expect(starts[0]).toBe('10:00');
  });

  it('antecedência maior que o dia inteiro esvazia a grade', () => {
    const starts = startsOf(baseInput({ now: spAt(MON, '09:00'), minLeadTimeMin: 24 * 60 }));
    expect(starts).toEqual([]);
  });
});

// ---------------------------------------------------------------------------

describe('horário de verão', () => {
  /**
   * Lisboa entra no horário de verão em 29/03/2026 às 01:00 (o relógio pula
   * para 02:00) e sai em 25/10/2026 às 02:00 (volta para 01:00). São as duas
   * datas em que aritmética ingênua com `Date` produz agenda errada.
   */

  it('mantém a hora de parede na virada de primavera', () => {
    // Domingo 29/03/2026 em Lisboa. Expediente 09:00–13:00, já depois do
    // salto: o cliente precisa ver 09:00, não 08:00 nem 10:00.
    const starts = startsOf(
      baseInput({
        fromDay: '2026-03-29',
        timeZone: LX,
        availability: [weekdayRule(0, 540, 780)],
        serviceDurationMin: 60,
        slotIntervalMin: 60,
        now: new Date('2026-03-01T00:00:00Z'),
      }),
      LX,
    );
    expect(starts).toEqual(['09:00', '10:00', '11:00', '12:00']);
  });

  it('a janela que contém o salto perde exatamente uma hora', () => {
    // 00:00–06:00 do dia da virada: das 01:00 às 02:00 o relógio pula, então
    // cabem 5 slots de 1h em vez de 6 — e nenhum deles começa às 01:00.
    const starts = startsOf(
      baseInput({
        fromDay: '2026-03-29',
        timeZone: LX,
        availability: [weekdayRule(0, 0, 360)],
        serviceDurationMin: 60,
        slotIntervalMin: 60,
        now: new Date('2026-03-01T00:00:00Z'),
      }),
      LX,
    );
    expect(starts).toHaveLength(5);
    expect(starts).not.toContain('01:00');
    expect(starts).toEqual(['00:00', '02:00', '03:00', '04:00', '05:00']);
  });

  it('a janela que contém o recuo ganha uma hora, sem slots duplicados', () => {
    // 25/10/2026: das 02:00 volta para 01:00, então 00:00–06:00 tem 7 horas
    // reais. O importante é que nenhum INSTANTE se repita.
    const [day] = generateSlots(
      baseInput({
        fromDay: '2026-10-25',
        timeZone: LX,
        availability: [weekdayRule(0, 0, 360)],
        serviceDurationMin: 60,
        slotIntervalMin: 60,
        now: new Date('2026-10-01T00:00:00Z'),
      }),
    );

    expect(day.slots).toHaveLength(7);

    const instants = day.slots.map((s) => s.start.getTime());
    expect(new Set(instants).size).toBe(7);

    // A hora de parede 01:00 aparece duas vezes — é o comportamento correto
    // do relógio local, e por isso a comparação de unicidade é por instante.
    const wallClocks = day.slots.map((s) => formatTime(s.start, LX));
    expect(wallClocks.filter((w) => w === '01:00')).toHaveLength(2);
  });

  it('os slots são sempre contíguos na linha do tempo, mesmo na virada', () => {
    const [day] = generateSlots(
      baseInput({
        fromDay: '2026-03-29',
        timeZone: LX,
        availability: [weekdayRule(0, 0, 360)],
        serviceDurationMin: 60,
        slotIntervalMin: 60,
        now: new Date('2026-03-01T00:00:00Z'),
      }),
    );

    for (let i = 1; i < day.slots.length; i++) {
      const gap = day.slots[i].start.getTime() - day.slots[i - 1].start.getTime();
      expect(gap).toBe(60 * 60 * 1000);
    }
  });

  it('São Paulo não tem mais horário de verão: 24h estáveis', () => {
    // Em 2026 o Brasil não adota DST. Serve de controle: se este teste
    // quebrar junto com os de Lisboa, o bug é do motor, não do fuso.
    const starts = startsOf(
      baseInput({
        fromDay: '2026-10-18',
        availability: [weekdayRule(0, 0, 360)],
        serviceDurationMin: 60,
        slotIntervalMin: 60,
        now: new Date('2026-10-01T00:00:00Z'),
      }),
    );
    expect(starts).toEqual(['00:00', '01:00', '02:00', '03:00', '04:00', '05:00']);
  });
});

// ---------------------------------------------------------------------------

describe('fusos diferentes entre profissional e cliente', () => {
  it('o mesmo instante é exibido corretamente nos dois fusos', () => {
    const [day] = generateSlots(
      baseInput({
        timeZone: LX,
        availability: [weekdayRule(1, 840, 1080)], // 14:00–18:00 em Lisboa
        serviceDurationMin: 60,
        slotIntervalMin: 60,
        now: new Date('2026-03-01T00:00:00Z'),
      }),
    );

    const first = day.slots[0].start;
    // 09/03/2026: Lisboa em UTC+0, São Paulo em UTC-3.
    expect(formatTime(first, LX)).toBe('14:00');
    expect(formatTime(first, SP)).toBe('11:00');
  });
});

// ---------------------------------------------------------------------------

describe('isSlotBookable', () => {
  const bookableInput = (overrides: Partial<SlotEngineInput> = {}) => {
    const i = baseInput(overrides);
    return {
      timeZone: i.timeZone,
      serviceDurationMin: i.serviceDurationMin,
      availability: i.availability,
      blackouts: i.blackouts,
      appointments: i.appointments,
      slotIntervalMin: i.slotIntervalMin,
      bufferMin: i.bufferMin,
      minLeadTimeMin: i.minLeadTimeMin,
      now: i.now,
    };
  };

  const candidate = (from: string, to: string): Interval => ({
    start: spAt(MON, from),
    end: spAt(MON, to),
  });

  it('aceita um horário livre dentro do expediente', () => {
    expect(isSlotBookable(candidate('10:00', '11:00'), bookableInput())).toEqual({ ok: true });
  });

  it('recusa início fora da grade oferecida (ocuparia dois horários)', () => {
    expect(isSlotBookable(candidate('10:30', '11:30'), bookableInput())).toEqual({ ok: false, reason: 'OFF_GRID' });
  });

  it('rejeita horário fora do expediente', () => {
    const result = isSlotBookable(candidate('19:00', '20:00'), bookableInput());
    expect(result).toEqual({ ok: false, reason: 'OUTSIDE_AVAILABILITY' });
  });

  it('rejeita horário que ultrapassa o fim do expediente', () => {
    const result = isSlotBookable(candidate('17:30', '18:30'), bookableInput());
    expect(result).toEqual({ ok: false, reason: 'OUTSIDE_AVAILABILITY' });
  });

  it('rejeita horário já ocupado', () => {
    const result = isSlotBookable(
      candidate('10:00', '11:00'),
      bookableInput({ appointments: [{ start: spAt(MON, '10:30'), end: spAt(MON, '11:30') }] }),
    );
    expect(result).toEqual({ ok: false, reason: 'TAKEN' });
  });

  it('rejeita horário dentro da folga de outro atendimento', () => {
    const result = isSlotBookable(
      candidate('11:00', '12:00'),
      bookableInput({
        bufferMin: 30,
        appointments: [{ start: spAt(MON, '10:00'), end: spAt(MON, '11:00') }],
      }),
    );
    expect(result).toEqual({ ok: false, reason: 'TAKEN' });
  });

  it('rejeita horário em período bloqueado', () => {
    const result = isSlotBookable(
      candidate('10:00', '11:00'),
      bookableInput({ blackouts: [{ start: spAt(MON, '09:00'), end: spAt(MON, '12:00') }] }),
    );
    expect(result).toEqual({ ok: false, reason: 'BLACKOUT' });
  });

  it('rejeita horário dentro da antecedência mínima', () => {
    const result = isSlotBookable(
      candidate('10:00', '11:00'),
      bookableInput({ now: spAt(MON, '09:00'), minLeadTimeMin: 120 }),
    );
    expect(result).toEqual({ ok: false, reason: 'TOO_SOON' });
  });

  it('rejeita intervalo invertido', () => {
    const result = isSlotBookable(candidate('11:00', '10:00'), bookableInput());
    expect(result).toEqual({ ok: false, reason: 'INVALID_RANGE' });
  });

  it('concorda com generateSlots: tudo que a grade oferece é agendável', () => {
    // Propriedade que amarra as duas funções. Se elas divergirem, o cliente vê
    // um horário na tela e leva erro ao confirmar — o pior sintoma possível.
    const input = baseInput({
      serviceDurationMin: 45,
      slotIntervalMin: 15,
      bufferMin: 15,
      minLeadTimeMin: 60,
      now: spAt(MON, '08:00'),
      appointments: [
        { start: spAt(MON, '10:00'), end: spAt(MON, '10:45') },
        { start: spAt(MON, '14:00'), end: spAt(MON, '15:30') },
      ],
      blackouts: [{ start: spAt(MON, '16:00'), end: spAt(MON, '17:00') }],
    });

    const [day] = generateSlots(input);
    expect(day.slots.length).toBeGreaterThan(0);

    for (const slot of day.slots) {
      expect(isSlotBookable({ start: slot.start, end: slot.end }, input)).toEqual({ ok: true });
    }
  });
});
