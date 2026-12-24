import { CheckCircle2, Copy, MessageCircle } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { approveRequest, declineRequest, rescheduleSession, saveEvolution, setOutcome, toggleConfirmed } from '@/app/actions';
import { ChargeStatus } from '@/components/charges';
import { ActionForm, Area, Field, SelectField, Submit } from '@/components/form';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { db } from '@/lib/db';
import { PROCEDURES } from '@/lib/clinical/catalog';
import { formatMoney } from '@/lib/domain';
import { statusLabel } from '@/lib/labels';
import { getSettings } from '@/lib/queries';
import { fmtLocal } from '@/lib/time';
import { reminderText, waLink } from '@/lib/whatsapp';

export const metadata = { title: 'Sessão' };

const outcomes = [
  { status: 'DONE', label: 'Realizada', charge: false },
  { status: 'NO_SHOW', label: 'Falta', charge: false },
  { status: 'NO_SHOW', label: 'Falta cobrada', charge: true },
  { status: 'CANCELLED', label: 'Cancelada (avisou)', charge: false },
  { status: 'SCHEDULED', label: 'Voltar para agendada', charge: false },
] as const;

type Snapshot = {
  painLevel: number | null;
  subjective: string;
  objective: string;
  procedures: string[];
  exercises: string;
  analysis: string;
  plan: string;
};

const asList = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

export default async function Sessao({ params, searchParams }: { params: { id: string }; searchParams: { copiar?: string } }) {
  const [s, settings] = await Promise.all([
    db.session.findUnique({
      where: { id: params.id },
      include: {
        patient: { select: { id: true, name: true, phone: true, cpf: true } },
        package: { select: { totalSessions: true } },
        charge: true,
        evolution: { include: { versions: { orderBy: { replacedAt: 'desc' } } } },
      },
    }),
    getSettings(),
  ]);
  if (!s) notFound();

  const previous = await db.evolution.findFirst({
    where: { session: { patientId: s.patientId, startsAt: { lt: s.startsAt } } },
    orderBy: { session: { startsAt: 'desc' } },
    include: { session: { select: { startsAt: true } } },
  });

  const ev = s.evolution;
  // "Copiar da anterior" preenche condutas/exercícios/plano; S, O e dor são sempre da sessão de hoje.
  const base = ev ?? (searchParams.copiar && previous ? { ...previous, subjective: '', objective: '', analysis: '', painLevel: null } : null);
  const chosen = new Set(asList(base?.procedures));
  const extraProcedures = [...chosen].filter((p) => !PROCEDURES.includes(p));
  const current = outcomes.find((o) => o.status === s.status && o.charge === s.noShowCharged);
  const wa = waLink(s.patient.phone, reminderText(s.patient.name.split(' ')[0], s.startsAt, settings.clinicName));

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <Link href={`/pacientes/${s.patient.id}`} className="text-sm text-primary">
          ← {s.patient.name}
        </Link>
        <h1 className="text-2xl font-bold first-letter:uppercase">{fmtLocal(s.startsAt, "EEEE, dd/MM 'às' HH:mm")}</h1>
        <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Badge variant="secondary">{statusLabel[s.status]}</Badge>
          {s.confirmedAt && <Badge variant="success">Confirmada</Badge>}
          {s.durationMinutes} min ·{' '}
          {s.package ? `Pacote de ${s.package.totalSessions}` : `Avulsa · ${formatMoney(s.priceCents ?? 0)}`}
          {s.charge && (
            <Link href={`/cobrancas/${s.charge.id}`} className="inline-flex items-center gap-1 text-primary">
              Cobrança <ChargeStatus c={s.charge} />
            </Link>
          )}
        </p>
        {s.requestedAt && !s.approvedAt && s.status === 'SCHEDULED' && (
          <div className="space-y-3 rounded-2xl bg-primary-muted p-4 text-primary-muted-foreground">
            <p className="text-[15px]">
              Pedido feito pelo paciente na página de agendamento em {fmtLocal(s.requestedAt, "dd/MM 'às' HH:mm")}.
              {!s.patient.cpf && ' Paciente novo: complete o cadastro (CPF) depois de aceitar.'}
            </p>
            <div className="flex gap-2">
              <form action={approveRequest.bind(null, s.id)}>
                <Submit size="sm">Aceitar pedido</Submit>
              </form>
              <form action={declineRequest.bind(null, s.id)}>
                <Submit size="sm" variant="ghost">
                  Recusar
                </Submit>
              </form>
            </div>
          </div>
        )}
        {s.status === 'SCHEDULED' && (
          <div className="flex flex-wrap gap-2">
            {wa && (
              <Button asChild variant="outline" size="sm">
                <a href={wa} target="_blank" rel="noopener noreferrer">
                  <MessageCircle /> Lembrar no WhatsApp
                </a>
              </Button>
            )}
            <form action={toggleConfirmed.bind(null, s.id)}>
              <Button variant={s.confirmedAt ? 'secondary' : 'outline'} size="sm" type="submit">
                <CheckCircle2 /> {s.confirmedAt ? 'Desmarcar confirmação' : 'Marcar como confirmada'}
              </Button>
            </form>
          </div>
        )}
      </header>

      <section className="space-y-2">
        <h2 className="font-semibold">Desfecho</h2>
        <ActionForm action={setOutcome.bind(null, s.id)} className="space-y-2">
          <div className="flex flex-wrap gap-2">
            {outcomes.map((o) => {
              const active = o === current;
              return (
                <Submit
                  key={o.label}
                  name="status"
                  value={o.charge ? 'NO_SHOW_CHARGED' : o.status}
                  variant={active ? 'default' : 'outline'}
                  aria-pressed={active}
                >
                  {o.label}
                </Submit>
              );
            })}
          </div>
        </ActionForm>
        <p className="text-xs text-muted-foreground">
          Falta comum não consome o pacote nem gera cobrança. Falta cobrada desconta uma sessão do pacote (ou cobra a avulsa).
        </p>
      </section>

      {(s.status === 'DONE' || ev) && (
        <section className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">Evolução (SOAP)</h2>
            {!ev && previous && !searchParams.copiar && (
              <Button asChild variant="ghost" size="sm">
                <Link href={`/sessoes/${s.id}?copiar=1`}>
                  <Copy /> Copiar condutas da sessão de {fmtLocal(previous.session.startsAt, 'dd/MM')}
                </Link>
              </Button>
            )}
          </div>
          {/* key força remontar o form quando o "copiar" troca os valores iniciais */}
          <ActionForm key={searchParams.copiar ? 'copy' : 'own'} action={saveEvolution.bind(null, s.id)} className="rounded-2xl border bg-card p-4">
            <SelectField label="Dor hoje (EVA 0–10)" name="painLevel" defaultValue={base?.painLevel ?? ''} className="max-w-xs">
              <option value="">Não avaliada</option>
              {Array.from({ length: 11 }, (_, i) => (
                <option key={i} value={i}>
                  {i}
                </option>
              ))}
            </SelectField>
            <Area label="S — Subjetivo (relato do paciente)" name="subjective" defaultValue={base?.subjective} />
            <Area label="O — Objetivo (achados, medidas)" name="objective" defaultValue={base?.objective} />
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Condutas realizadas</legend>
              <div className="flex flex-wrap gap-1.5">
                {[...PROCEDURES, ...extraProcedures].map((p) => (
                  <label
                    key={p}
                    className="flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-sm text-muted-foreground transition-colors duration-150 hover:bg-muted has-[:checked]:border-transparent has-[:checked]:bg-primary-muted has-[:checked]:text-primary-muted-foreground has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring"
                  >
                    <input type="checkbox" name="procedures" value={p} defaultChecked={chosen.has(p)} className="sr-only" />
                    {p}
                  </label>
                ))}
              </div>
            </fieldset>
            <Area label="Exercícios (séries × repetições, carga)" name="exercises" defaultValue={base?.exercises} />
            <Area label="A — Avaliação / resposta ao tratamento" name="analysis" defaultValue={base?.analysis} />
            <Area label="P — Plano para a próxima sessão" name="plan" defaultValue={base?.plan} />
            <Submit>Salvar evolução</Submit>
          </ActionForm>

          {ev && ev.versions.length > 0 && (
            <details className="rounded-2xl border bg-card p-4">
              <summary className="cursor-pointer text-sm text-primary">Versões anteriores ({ev.versions.length})</summary>
              <ol className="mt-3 space-y-3 text-sm">
                {ev.versions.map((v) => {
                  const snap = v.snapshot as Partial<Snapshot>;
                  return (
                    <li key={v.id} className="space-y-0.5 border-l-2 pl-3">
                      <p className="text-xs text-muted-foreground">
                        Escrita em {fmtLocal(v.writtenAt, 'dd/MM/yyyy HH:mm')} · substituída em {fmtLocal(v.replacedAt, 'dd/MM/yyyy HH:mm')}
                      </p>
                      {snap.painLevel != null && <p>Dor: {snap.painLevel}/10</p>}
                      {snap.subjective && <p className="whitespace-pre-line">S: {snap.subjective}</p>}
                      {snap.objective && <p className="whitespace-pre-line">O: {snap.objective}</p>}
                      {asList(snap.procedures).length > 0 && <p>Condutas: {asList(snap.procedures).join(', ')}</p>}
                      {snap.exercises && <p className="whitespace-pre-line">Exercícios: {snap.exercises}</p>}
                      {snap.analysis && <p className="whitespace-pre-line">A: {snap.analysis}</p>}
                      {snap.plan && <p className="whitespace-pre-line">P: {snap.plan}</p>}
                    </li>
                  );
                })}
              </ol>
            </details>
          )}
        </section>
      )}

      <section className="space-y-2">
        <h2 className="font-semibold">Remarcar</h2>
        <ActionForm action={rescheduleSession.bind(null, s.id)} className="rounded-2xl border bg-card p-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Data" name="date" type="date" defaultValue={fmtLocal(s.startsAt, 'yyyy-MM-dd')} required />
            <Field label="Horário" name="time" type="time" defaultValue={fmtLocal(s.startsAt, 'HH:mm')} required />
            <Field label="Duração (min)" name="duration" type="number" defaultValue={s.durationMinutes} required />
          </div>
          <Submit variant="outline">Remarcar</Submit>
        </ActionForm>
      </section>
    </div>
  );
}
