import { AlertTriangle, Check, Circle } from 'lucide-react';
import Link from 'next/link';

import { toggleGoal } from '@/app/actions';
import { LineChart } from '@/components/line-chart';
import { PackageTape } from '@/components/tape';
import { Badge } from '@/components/ui/badge';
import { readAssessmentData, readGoals } from '@/lib/clinical/assessment';
import { compareScores, SCALES_BY_KEY } from '@/lib/clinical/scales';
import { packageUsage } from '@/lib/domain';
import { dateOnly, fmtDateOnly, fmtLocal, todayISO } from '@/lib/time';
import { cn } from '@/lib/utils';

import type { PatientFull } from '../data';

const pl = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function Card({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="space-y-3 rounded-2xl border bg-card p-4 md:p-5">
      <div className="flex min-h-6 items-center justify-between gap-2">
        <h2 className="text-[15px] font-bold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function SummaryTab({ p }: { p: PatientFull }) {
  const now = new Date();
  const today = dateOnly(todayISO());
  const current = p.assessments.find((a) => a.kind !== 'DISCHARGE') ?? p.assessments[0];
  const data = current ? readAssessmentData(current.data) : null;
  const goals = current ? readGoals(current.goals) : [];

  const done = [...p.sessions].reverse().filter((s) => s.status === 'DONE');
  const pain = done
    .filter((s) => s.evolution?.painLevel != null)
    .map((s) => ({ x: fmtLocal(s.startsAt, 'dd/MM'), y: s.evolution!.painLevel! }));

  const overdue = p.charges.filter((c) => !c.paidAt && c.dueDate < today);
  const upcoming = p.sessions.filter((s) => s.status === 'SCHEDULED' && s.startsAt >= now).reverse().slice(0, 5);
  const pending = p.sessions.filter((s) => s.status === 'SCHEDULED' && s.startsAt < now);
  const missingEvolution = p.sessions.filter((s) => s.status === 'DONE' && !s.evolution);
  const noShows = p.sessions.filter((s) => s.status === 'NO_SHOW').length;

  // Primeira vs última aplicação de cada escala.
  const byScale = new Map<string, typeof p.scaleResults>();
  for (const r of p.scaleResults) byScale.set(r.scale, [...(byScale.get(r.scale) ?? []), r]);

  const alerts: { text: string; href?: string }[] = [
    ...(data?.redFlags.length ? [{ text: `Bandeiras vermelhas: ${data.redFlags.join(', ')}` }] : []),
    ...(overdue.length ? [{ text: `${pl(overdue.length, 'cobrança', 'cobranças')} em atraso`, href: `/pacientes/${p.id}?aba=financeiro` }] : []),
    ...(pending.length ? [{ text: pending.length === 1 ? '1 sessão passada sem desfecho' : `${pending.length} sessões passadas sem desfecho`, href: `/sessoes/${pending[0].id}` }] : []),
    ...(missingEvolution.length
      ? [{ text: missingEvolution.length === 1 ? '1 sessão realizada sem evolução' : `${missingEvolution.length} sessões realizadas sem evolução`, href: `/sessoes/${missingEvolution[0].id}` }]
      : []),
    ...p.packages
      .filter((pk) => pk.expiresAt && pk.expiresAt < today && packageUsage(pk.totalSessions, pk.sessions).remaining > 0)
      .map(() => ({ text: 'Pacote com validade vencida e sessões restantes' })),
  ];

  return (
    <div className="space-y-4">
      {alerts.length > 0 && (
        <ul className="space-y-1.5">
          {alerts.map((a) => (
            <li key={a.text}>
              {a.href ? (
                <Link href={a.href} className="flex min-h-11 items-center gap-2 rounded-lg bg-warning-muted px-3 py-2 text-sm text-warning transition-[filter] duration-150 hover:brightness-[0.98]">
                  <AlertTriangle className="size-4 shrink-0 stroke-[1.75]" aria-hidden /> {a.text}
                </Link>
              ) : (
                <p className="flex items-center gap-2 rounded-lg bg-destructive-muted px-3 py-2 text-sm text-destructive">
                  <AlertTriangle className="size-4 shrink-0 stroke-[1.75]" aria-hidden /> {a.text}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}

      <section aria-labelledby="dor" className="rounded-2xl border bg-card p-4 md:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="dor" className="text-[15px] font-bold">
              Dor por sessão
            </h2>
            <p className="text-[13px] text-muted-foreground">EVA de 0 a 10, menor é melhor</p>
          </div>
          {pain.length > 0 && (
            <p className="text-right">
              <span className="figure text-[40px] font-medium leading-none">{pain[pain.length - 1].y}</span>
              <span className="figure text-[15px] text-subtle">/10</span>
              {pain.length > 1 && (
                <span className="block text-[13px] text-muted-foreground">
                  {pain[0].y - pain[pain.length - 1].y > 0
                    ? `${pain[0].y - pain[pain.length - 1].y} a menos que na 1ª sessão`
                    : pain[0].y === pain[pain.length - 1].y
                      ? 'igual à 1ª sessão'
                      : `${pain[pain.length - 1].y - pain[0].y} a mais que na 1ª sessão`}
                </span>
              )}
            </p>
          )}
        </div>
        <div className="mt-4">
          <LineChart points={pain} min={0} max={10} unit="/10" invert height={220} title="Dor por sessão" />
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card
          title="Quadro atual"
          action={
            current && (
              <Link href={`/avaliacoes/${current.id}`} className="text-sm text-primary">
                Ver avaliação
              </Link>
            )
          }
        >
          {current ? (
            <div className="space-y-2 text-sm">
              <p className="text-xs text-muted-foreground">Avaliado em {fmtDateOnly(current.date)}</p>
              <p className="font-medium">{current.diagnosis}</p>
              {current.chiefComplaint && <p className="text-muted-foreground">Queixa: {current.chiefComplaint}</p>}
              {current.plan && <p className="whitespace-pre-line">Plano: {current.plan}</p>}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Sem avaliação.{' '}
              <Link href={`/pacientes/${p.id}/avaliacao`} className="text-primary underline">
                Fazer avaliação inicial
              </Link>
            </p>
          )}
        </Card>

        <Card title={`Objetivos${goals.length ? ` (${goals.filter((g) => g.achieved).length}/${goals.length})` : ''}`}>
          {goals.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum objetivo definido na avaliação.</p>
          ) : (
            <ul className="space-y-1">
              {goals.map((g, i) => (
                <li key={i}>
                  <form action={toggleGoal.bind(null, current!.id, i)}>
                    <button
                      type="submit"
                      className={cn(
                        'flex min-h-11 w-full items-start gap-2.5 rounded-lg px-2 py-2.5 text-left text-[15px] transition-colors duration-150 hover:bg-muted',
                        g.achieved && 'text-success',
                      )}
                      aria-pressed={g.achieved}
                    >
                      {g.achieved ? (
                        <Check className="mt-0.5 size-4 shrink-0 stroke-[2]" aria-hidden />
                      ) : (
                        <Circle className="mt-0.5 size-4 shrink-0 stroke-[1.75] text-subtle" aria-hidden />
                      )}
                      <span className={cn(g.achieved && 'line-through decoration-1')}>{g.text}</span>
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {byScale.size > 0 && (
        <Card
          title="Escalas"
          action={
            <Link href={`/pacientes/${p.id}?aba=escalas`} className="text-sm text-primary">
              Detalhes
            </Link>
          }
        >
          <ul className="grid gap-2 sm:grid-cols-2">
            {[...byScale.entries()].map(([key, list]) => {
              const def = SCALES_BY_KEY[key];
              if (!def) return null;
              const first = list[0];
              const last = list[list.length - 1];
              const cmp = list.length > 1 ? compareScores(def, first.score, last.score) : null;
              return (
                <li key={key} className="rounded-xl bg-muted/60 p-3 text-sm">
                  <p className="font-medium">{def.name}</p>
                  <p>
                    <span className="figure text-lg font-medium">
                      {last.score}
                      {def.unit}
                    </span>{' '}
                    <span className="text-muted-foreground">{def.interpret(last.score)}</span>
                  </p>
                  {cmp && (
                    <p className="flex flex-wrap items-center gap-1.5 text-xs">
                      {cmp.delta > 0 ? '+' : ''}
                      {cmp.delta} desde {fmtDateOnly(first.date, 'dd/MM')}
                      {cmp.better != null && (
                        <Badge variant={cmp.better ? 'success' : 'destructive'}>{cmp.better ? 'melhora' : 'piora'}</Badge>
                      )}
                      {cmp.relevant && <Badge variant="primary">clinicamente relevante</Badge>}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Próximas sessões">
          {upcoming.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhuma agendada</p>
          ) : (
            <ul className="divide-y text-sm">
              {upcoming.map((s) => (
                <li key={s.id}>
                  <Link href={`/sessoes/${s.id}`} className="flex min-h-11 items-center justify-between transition-colors duration-150 hover:text-primary">
                    <span className="first-letter:uppercase">{fmtLocal(s.startsAt, "EEE dd/MM 'às' HH:mm")}</span>
                    <span className="text-muted-foreground">{s.confirmedAt ? 'Confirmada' : s.packageId ? 'Pacote' : 'Avulsa'}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Pacotes e frequência">
          {p.packages.map((pk) => {
            const u = packageUsage(pk.totalSessions, pk.sessions);
            return (
              <div key={pk.id} className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>
                    {u.used} de {pk.totalSessions} feitas
                  </span>
                  <span className="figure text-muted-foreground">
                    {u.scheduled} agendada{u.scheduled === 1 ? '' : 's'} · {u.unbooked} livre{u.unbooked === 1 ? '' : 's'}
                  </span>
                </div>
                <PackageTape total={pk.totalSessions} used={u.used} scheduled={u.scheduled} />
              </div>
            );
          })}
          <p className="text-sm text-muted-foreground">
            {pl(done.length, 'sessão realizada', 'sessões realizadas')} · {pl(noShows, 'falta', 'faltas')}
            {done.length + noShows > 0 && ` · ${Math.round((done.length / (done.length + noShows)) * 100)}% de presença`}
          </p>
        </Card>
      </div>

      {(p.notes || p.referredBy || p.emergencyContact) && (
        <Card title="Observações do cadastro">
          <dl className="space-y-1 text-sm">
            {p.referredBy && <div>Encaminhado por: {p.referredBy}</div>}
            {p.emergencyContact && <div>Contato de emergência: {p.emergencyContact}</div>}
            {p.notes && <div className="whitespace-pre-line">{p.notes}</div>}
          </dl>
        </Card>
      )}
    </div>
  );
}
