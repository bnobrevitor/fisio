'use client';

import { CalendarCheck } from 'lucide-react';
import { useState } from 'react';
import { useFormState } from 'react-dom';

import { requestBooking } from '@/app/agendar/actions';
import { Field, Submit } from '@/components/form';
import { cn } from '@/lib/utils';

export type BookingDay = { day: string; weekday: string; date: string; slots: { iso: string; time: string }[] };

/** Escolha de dia e horário + dados do paciente. Datas já vêm formatadas no fuso da clínica. */
export function BookingPicker({ days, duration, clinic }: { days: BookingDay[]; duration: number; clinic: string }) {
  const [state, action] = useFormState(requestBooking, null);
  const [dayKey, setDayKey] = useState(days[0]?.day);
  const [slot, setSlot] = useState<string | null>(null);
  const day = days.find((d) => d.day === dayKey);
  const chosen = day?.slots.find((s) => s.iso === slot);

  if (state?.done) {
    return (
      <section className="rounded-2xl border bg-card p-6 text-center" aria-live="polite">
        <CalendarCheck className="mx-auto size-8 stroke-[1.5] text-tape" aria-hidden />
        <h2 className="mt-3 text-2xl font-bold">Pedido enviado</h2>
        <p className="mt-2 text-[15px] first-letter:uppercase">{state.done.label}</p>
        <p className="mt-3 text-[15px] text-muted-foreground">
          {clinic || 'A clínica'} vai confirmar pelo WhatsApp. O horário fica reservado para você até lá.
        </p>
      </section>
    );
  }

  if (days.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed p-6 text-center text-[15px] text-muted-foreground">
        Nenhum horário livre nos próximos dias. Fale com a clínica pelo WhatsApp.
      </p>
    );
  }

  return (
    <form action={action} className="space-y-6">
      <section aria-labelledby="dia" className="space-y-3">
        <h2 id="dia" className="text-[15px] font-bold">
          Dia
        </h2>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {days.map((d) => (
            <button
              key={d.day}
              type="button"
              aria-pressed={d.day === dayKey}
              onClick={() => {
                setDayKey(d.day);
                setSlot(null);
              }}
              className={cn(
                'flex min-h-14 min-w-[4.5rem] shrink-0 flex-col items-center justify-center rounded-xl border px-3 transition-colors duration-150',
                d.day === dayKey ? 'border-transparent bg-ink text-ink-foreground' : 'bg-card hover:bg-muted',
              )}
            >
              <span className="text-[13px] first-letter:uppercase">{d.weekday.slice(0, 3)}</span>
              <span className="figure text-[15px]">{d.date}</span>
            </button>
          ))}
        </div>
      </section>

      <section aria-labelledby="horario" className="space-y-3">
        <h2 id="horario" className="text-[15px] font-bold">
          Horário <span className="font-normal text-muted-foreground">· sessão de {duration} min</span>
        </h2>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {day?.slots.map((s) => (
            <button
              key={s.iso}
              type="button"
              aria-pressed={s.iso === slot}
              onClick={() => setSlot(s.iso)}
              className={cn(
                'figure flex h-11 items-center justify-center rounded-full text-[15px] transition-colors duration-150',
                s.iso === slot ? 'bg-tape text-white' : 'bg-primary-muted text-primary-muted-foreground hover:brightness-[0.97]',
              )}
            >
              {s.time}
            </button>
          ))}
        </div>
      </section>

      {chosen && (
        <section aria-labelledby="dados" className="space-y-4 rounded-2xl border bg-card p-5">
          <h2 id="dados" className="text-[15px] font-bold">
            Seus dados <span className="font-normal text-muted-foreground">· {day!.weekday}, {day!.date} às {chosen.time}</span>
          </h2>
          <input type="hidden" name="startsAt" value={chosen.iso} />
          {/* Isca para robôs: fora da tela e fora do teclado. */}
          <div aria-hidden className="absolute -left-[9999px]">
            <label>
              Site <input name="website" tabIndex={-1} autoComplete="off" />
            </label>
          </div>
          <Field label="Nome completo" name="name" autoComplete="name" required minLength={3} maxLength={120} />
          <Field label="Celular com DDD" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="(11) 98888-1111" required />
          <label className="flex items-start gap-3 text-sm text-muted-foreground">
            <input type="checkbox" name="consent" required className="mt-0.5 size-5 shrink-0 accent-[hsl(var(--tape))]" />
            <span>Autorizo o uso do meu nome e telefone para agendar e falar comigo sobre a consulta (LGPD).</span>
          </label>
          {state?.error && (
            <p role="alert" className="rounded-lg bg-destructive-muted px-3 py-2.5 text-sm text-destructive">
              {state.error}
            </p>
          )}
          <Submit className="w-full">Pedir este horário</Submit>
        </section>
      )}
    </form>
  );
}
