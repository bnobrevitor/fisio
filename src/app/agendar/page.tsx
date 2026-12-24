import { BookingPicker, type BookingDay } from '@/components/booking-picker';
import { TapeMark } from '@/components/tape';
import { getOpenSlots } from '@/lib/booking';
import { getSettings } from '@/lib/queries';
import { fmtDayISO, fmtTime } from '@/lib/time';

// Página PÚBLICA: mostra só horários livres, nunca nomes de pacientes.
export const metadata = { title: 'Agendar sessão', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function Agendar() {
  const [open, s] = await Promise.all([getOpenSlots(), getSettings()]);
  const days: BookingDay[] = (open ?? []).map((d) => ({
    day: d.day,
    weekday: fmtDayISO(d.day, 'EEEE'),
    date: fmtDayISO(d.day, 'dd/MM'),
    slots: d.slots.map((x) => ({ iso: x.start.toISOString(), time: fmtTime(x.start) })),
  }));

  return (
    <main className="mx-auto min-h-dvh max-w-xl px-4 pb-12 pt-6">
      <header className="mb-6 space-y-1">
        <div className="flex items-center gap-2.5 pb-3">
          <TapeMark />
          <span className="text-lg font-bold">{s.clinicName || 'Fisio'}</span>
        </div>
        <h1 className="text-[28px] font-bold leading-tight">Agendar sessão de fisioterapia</h1>
        <p className="text-[15px] text-muted-foreground">
          {[s.therapistName, s.crefito && `Crefito ${s.crefito}`, s.clinicAddress].filter(Boolean).join(' · ') ||
            'Escolha um horário livre e a clínica confirma pelo WhatsApp'}
        </p>
      </header>
      {open === null ? (
        <p className="rounded-2xl border border-dashed p-6 text-center text-[15px] text-muted-foreground">
          O agendamento online está fechado no momento. Fale com a clínica pelo WhatsApp.
        </p>
      ) : (
        <BookingPicker days={days} duration={s.defaultDurationMinutes} clinic={s.clinicName} />
      )}
    </main>
  );
}
