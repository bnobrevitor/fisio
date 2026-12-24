import { Trash2 } from 'lucide-react';
import { headers } from 'next/headers';

import { addBlackout, removeBlackout, saveBooking, saveSettings, sendTestEmail, sendTestReminder } from '@/app/actions';
import { ActionForm, Field, Submit } from '@/components/form';
import { SignOutButton } from '@/components/sign-out-button';
import { formatCpf } from '@/lib/domain';
import { Button } from '@/components/ui/button';
import { db } from '@/lib/db';
import { getSettings } from '@/lib/queries';
import { connectionState, emailConfigured, pushConfigured, remindersConfigured } from '@/lib/reminders';
import { fmtLocal, todayISO } from '@/lib/time';

const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const hm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const timeCls =
  'h-11 w-full min-w-0 rounded-lg border border-input bg-card px-2 font-mono text-[15px] tabular-nums focus-visible:border-tape focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tape/25';

export const metadata = { title: 'Ajustes' };

export default async function Configuracoes() {
  const [s, rules, blackouts] = await Promise.all([
    getSettings(),
    db.availability.findMany({ orderBy: [{ weekday: 'asc' }, { startMinute: 'asc' }] }),
    db.blackout.findMany({ where: { endAt: { gte: new Date() } }, orderBy: { startAt: 'asc' } }),
  ]);
  const [waState, pushPatients] = await Promise.all([
    remindersConfigured() ? connectionState().catch(() => 'inacessível') : null,
    db.pushSubscription.groupBy({ by: ['patientId'] }).then((r) => r.length),
  ]);
  const cronOk = (process.env.CRON_SECRET ?? '').length >= 24;
  const h = headers();
  const publicUrl = `${h.get('x-forwarded-proto') ?? 'http'}://${h.get('host')}/agendar`;
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Ajustes</h1>
      <ActionForm action={saveSettings} className="rounded-2xl border bg-card p-4">
        <h2 className="font-semibold">Dados para recibos, documentos e prontuário</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Seu nome" name="therapistName" defaultValue={s.therapistName} />
          <Field label="CPF" name="therapistCpf" inputMode="numeric" defaultValue={s.therapistCpf && formatCpf(s.therapistCpf)} />
          <Field label="CREFITO" name="crefito" defaultValue={s.crefito} />
          <Field label="Nome da clínica" name="clinicName" defaultValue={s.clinicName} />
          <Field label="Telefone da clínica" name="clinicPhone" type="tel" defaultValue={s.clinicPhone} />
          <Field label="Cidade / endereço da clínica" name="clinicAddress" defaultValue={s.clinicAddress} />
        </div>
        <h2 className="pt-2 font-semibold">Padrões da agenda</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Preço da sessão avulsa (R$)"
            name="defaultPrice"
            inputMode="decimal"
            defaultValue={(s.defaultPriceCents / 100).toFixed(2).replace('.', ',')}
          />
          <Field
            label="Duração da sessão (min)"
            name="defaultDurationMinutes"
            type="number"
            min={5}
            defaultValue={s.defaultDurationMinutes}
          />
          <Field label="Início do expediente (hora)" name="dayStartHour" type="number" min={0} max={23} defaultValue={s.dayStartHour} />
          <Field label="Fim do expediente (hora)" name="dayEndHour" type="number" min={1} max={24} defaultValue={s.dayEndHour} />
        </div>
        <Submit>Salvar</Submit>
      </ActionForm>
      <section className="space-y-4 rounded-2xl border bg-card p-4" aria-labelledby="lembretes-auto">
        <div>
          <h2 id="lembretes-auto" className="font-bold">
            Lembrete automático das sessões
          </h2>
          <p className="text-sm text-muted-foreground">30 minutos antes de cada sessão. Guia: docs/LEMBRETES-WHATSAPP.md</p>
        </div>
        <ul className="space-y-3 text-[15px]">
          <Channel ok={cronOk} label="Agendador (cron-job.org)" detail={cronOk ? 'Senha CRON_SECRET definida' : 'Defina CRON_SECRET e crie o agendamento a cada 5 min'} />
          <Channel
            ok={pushConfigured()}
            label="Notificação do site"
            detail={
              pushConfigured()
                ? `${pushPatients} ${pushPatients === 1 ? 'paciente ativou' : 'pacientes ativaram'} pelo link dos exercícios`
                : 'Defina as chaves VAPID'
            }
          />
          <Channel
            ok={emailConfigured()}
            label="E-mail"
            detail={emailConfigured() ? 'Para quem aceitou no cadastro e tem e-mail' : 'Defina SMTP_URL e SMTP_FROM'}
          />
          <Channel
            ok={waState === 'open'}
            label="WhatsApp"
            detail={
              waState === null ? 'Não configurado (precisa do servidor Evolution API)' : waState === 'open' ? 'Conectado' : `Desconectado (${waState}): reconecte pelo QR code`
            }
          />
        </ul>
        <div className="flex flex-wrap gap-2">
          {emailConfigured() && (
            <ActionForm action={sendTestEmail}>
              <Submit variant="outline">Testar e-mail</Submit>
            </ActionForm>
          )}
          {waState !== null && (
            <ActionForm action={sendTestReminder}>
              <Submit variant="outline">Testar WhatsApp</Submit>
            </ActionForm>
          )}
        </div>
      </section>
      <ActionForm action={saveBooking} className="rounded-2xl border bg-card p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-bold">Agendamento online</h2>
            <p className="text-sm text-muted-foreground">
              O paciente pede um horário livre em{' '}
              <a href="/agendar" target="_blank" className="text-primary underline-offset-4 hover:underline">
                {publicUrl}
              </a>{' '}
              e você confirma na tela Hoje.
            </p>
          </div>
          <label className="flex min-h-11 items-center gap-2.5 text-[15px]">
            <input type="checkbox" name="bookingEnabled" defaultChecked={s.bookingEnabled} className="size-5 accent-[hsl(var(--tape))]" />
            Aberto para pedidos
          </label>
        </div>

        <fieldset className="space-y-2">
          <legend className="pb-1 text-sm text-muted-foreground">Horários de atendimento (até dois períodos por dia)</legend>
          {WEEKDAYS.map((name, d) => {
            const day = rules.filter((r) => r.weekday === d);
            return (
              <div key={d} className="grid grid-cols-[5.5rem_1fr] items-center gap-2 sm:grid-cols-[6rem_1fr_1fr]">
                <span className="text-[15px]">{name}</span>
                {[0, 1].map((i) => (
                  <div key={i} className={i === 1 ? 'col-start-2 flex items-center gap-1.5 sm:col-start-auto' : 'flex items-center gap-1.5'}>
                    <input type="time" step={300} name={`w${d}_${i}_start`} aria-label={`${name}, período ${i + 1}, início`} defaultValue={day[i] ? hm(day[i].startMinute) : ''} className={timeCls} />
                    <span className="text-subtle" aria-hidden>
                      –
                    </span>
                    <input type="time" step={300} name={`w${d}_${i}_end`} aria-label={`${name}, período ${i + 1}, fim`} defaultValue={day[i] ? hm(day[i].endMinute) : ''} className={timeCls} />
                  </div>
                ))}
              </div>
            );
          })}
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-4 sm:items-end">
          <Field label="Intervalo entre horários (min)" name="slotIntervalMinutes" type="number" min={10} max={240} defaultValue={s.slotIntervalMinutes} />
          <Field label="Folga após a sessão (min)" name="bufferMinutes" type="number" min={0} max={120} defaultValue={s.bufferMinutes} />
          <Field label="Antecedência mínima (h)" name="minLeadHours" type="number" min={0} max={168} defaultValue={s.minLeadHours} />
          <Field label="Dias à frente" name="bookingDays" type="number" min={1} max={90} defaultValue={s.bookingDays} />
        </div>
        <Submit>Salvar agendamento online</Submit>
      </ActionForm>

      <section className="space-y-3 rounded-2xl border bg-card p-4">
        <h2 className="font-bold">Bloqueios</h2>
        <p className="text-sm text-muted-foreground">Férias, feriados e dias sem atendimento. Esses dias somem da página de agendamento.</p>
        {blackouts.length > 0 && (
          <ul className="divide-y rounded-xl border">
            {blackouts.map((b) => (
              <li key={b.id} className="flex min-h-12 items-center gap-3 px-3">
                <span className="figure text-[15px]">
                  {fmtLocal(b.startAt, 'dd/MM')}
                  {fmtLocal(b.startAt, 'dd/MM') !== fmtLocal(new Date(b.endAt.getTime() - 1), 'dd/MM') && ` – ${fmtLocal(new Date(b.endAt.getTime() - 1), 'dd/MM')}`}
                </span>
                <span className="min-w-0 flex-1 truncate text-muted-foreground">{b.reason}</span>
                <form action={removeBlackout.bind(null, b.id)}>
                  <Button variant="ghost" size="icon-sm" type="submit" aria-label="Remover bloqueio">
                    <Trash2 />
                  </Button>
                </form>
              </li>
            ))}
          </ul>
        )}
        <ActionForm action={addBlackout} className="grid gap-3 sm:grid-cols-[1fr_1fr_2fr_auto] sm:items-end sm:space-y-0">
          <Field label="De" name="from" type="date" min={todayISO()} required />
          <Field label="Até" name="to" type="date" min={todayISO()} required />
          <Field label="Motivo (opcional)" name="reason" maxLength={80} />
          <Submit variant="outline">Adicionar</Submit>
        </ActionForm>
      </section>

      <SignOutButton />
    </div>
  );
}

function Channel({ ok, label, detail }: { ok: boolean; label: string; detail: string }) {
  return (
    <li className="flex items-start gap-3">
      <span aria-hidden className={`mt-[7px] size-2.5 shrink-0 rounded-full ${ok ? 'bg-success' : 'bg-subtle/40'}`} />
      <span>
        {label}
        <span className="sr-only">{ok ? ': ligado' : ': desligado'}</span>
        <span className="block text-sm text-muted-foreground">{detail}</span>
      </span>
    </li>
  );
}
