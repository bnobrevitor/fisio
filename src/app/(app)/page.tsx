import { AlertTriangle, Cake, ChevronRight, ClipboardPen, Clock, MessageCircle, Package as PackageIcon, UserX } from 'lucide-react';
import Link from 'next/link';

import { approveRequest, declineRequest } from '@/app/actions';
import { DayTape } from '@/components/day-tape';
import { Submit } from '@/components/form';
import { PackageTape } from '@/components/tape';
import { Button } from '@/components/ui/button';
import { db } from '@/lib/db';
import { formatMoney, packageUsage } from '@/lib/domain';
import { getAgenda } from '@/lib/queries';
import { addDaysISO, dateOnly, fmtDayISO, fmtLocal, fmtTime, localRange, todayISO } from '@/lib/time';
import { waLink } from '@/lib/whatsapp';

export const metadata = { title: 'Hoje' };

function until(from: Date, to: Date) {
  const min = Math.round((to.getTime() - from.getTime()) / 60000);
  if (min <= 0) return 'agora';
  if (min < 60) return `em ${min} min`;
  const h = Math.floor(min / 60);
  return `em ${h} h${min % 60 ? ` ${String(min % 60).padStart(2, '0')}` : ''}`;
}

export default async function Hoje() {
  const today = todayISO();
  const now = new Date();
  const [monthFrom, monthTo] = [localRange(`${today.slice(0, 7)}-01`)[0], new Date()];
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 86400000);

  const requests = await db.session.findMany({
    where: { requestedAt: { not: null }, approvedAt: null, status: 'SCHEDULED', startsAt: { gte: now } },
    orderBy: { startsAt: 'asc' },
    include: { patient: { select: { id: true, name: true, phone: true, cpf: true } } },
  });
  const [sessions, pendingOutcome, missingEvolution, overdue, packages, patients, monthDone, monthNoShow, monthRevenue] = await Promise.all([
    getAgenda(today, 1),
    db.session.findMany({
      where: { status: 'SCHEDULED', startsAt: { lt: localRange(today)[0] } },
      orderBy: { startsAt: 'desc' },
      take: 5,
      include: { patient: { select: { name: true } } },
    }),
    db.session.findMany({
      where: { status: 'DONE', evolution: null },
      orderBy: { startsAt: 'desc' },
      take: 5,
      include: { patient: { select: { name: true } } },
    }),
    db.charge.aggregate({ where: { paidAt: null, dueDate: { lt: dateOnly(today) } }, _sum: { amountCents: true }, _count: true }),
    db.package.findMany({
      where: { patient: { archivedAt: null } },
      include: { patient: { select: { id: true, name: true } }, sessions: { select: { status: true, noShowCharged: true } } },
    }),
    db.patient.findMany({
      where: { archivedAt: null },
      select: {
        id: true,
        name: true,
        phone: true,
        birthDate: true,
        sessions: { where: { OR: [{ status: 'DONE' }, { status: 'SCHEDULED', startsAt: { gte: now } }] }, orderBy: { startsAt: 'desc' }, take: 1, select: { startsAt: true, status: true } },
        assessments: { orderBy: { date: 'desc' }, take: 1, select: { kind: true } },
      },
    }),
    db.session.count({ where: { status: 'DONE', startsAt: { gte: monthFrom, lt: monthTo } } }),
    db.session.count({ where: { status: 'NO_SHOW', startsAt: { gte: monthFrom, lt: monthTo } } }),
    db.charge.aggregate({ where: { paidAt: { gte: dateOnly(`${today.slice(0, 7)}-01`) } }, _sum: { amountCents: true } }),
  ]);

  const ending = packages
    .map((p) => ({ p, u: packageUsage(p.totalSessions, p.sessions) }))
    .filter(({ u }) => u.remaining > 0 && u.remaining <= 2);

  // Aniversários nos próximos 7 dias (compara só mês/dia).
  const next7 = new Set(Array.from({ length: 7 }, (_, i) => addDaysISO(today, i).slice(5)));
  const birthdays = patients.filter((p) => p.birthDate && next7.has(p.birthDate.toISOString().slice(5, 10)));

  // Sem retorno: última sessão realizada há mais de 30 dias, nada agendado e sem alta.
  const inactive = patients.filter((p) => {
    const last = p.sessions[0];
    return last && last.status === 'DONE' && last.startsAt < thirtyDaysAgo && p.assessments[0]?.kind !== 'DISCHARGE';
  });

  const active = sessions.filter((s) => s.status !== 'CANCELLED');
  const doneToday = sessions.filter((s) => s.status === 'DONE').length;
  const unconfirmed = sessions.filter((s) => s.status === 'SCHEDULED' && !s.confirmedAt && s.startsAt > now).length;
  const attendanceRate = monthDone + monthNoShow ? Math.round((monthDone / (monthDone + monthNoShow)) * 100) : null;

  // Próximo: o primeiro agendado que ainda não terminou.
  // Sem mais nada hoje, mostra o próximo dos 7 dias seguintes (à noite o fisio olha o amanhã).
  const next =
    sessions.find((s) => s.status === 'SCHEDULED' && (!s.requestedAt || s.approvedAt) && s.startsAt.getTime() + s.durationMinutes * 60000 > now.getTime()) ??
    (await getAgenda(addDaysISO(today, 1), 7)).find((s) => s.status === 'SCHEDULED' && (!s.requestedAt || s.approvedAt));
  const nextIsToday = next ? fmtLocal(next.startsAt, 'yyyy-MM-dd') === today : false;
  const nextWa = next && waLink(next.patient.phone, `Olá, ${next.patient.name.split(' ')[0]}!`);
  const ddmm = (d: Date) => <span className="figure">{fmtLocal(d, 'dd/MM')}</span>;
  const pending: { key: string; href: string; icon: React.ReactNode; who: string; what: string; when: React.ReactNode }[] = [
    ...pendingOutcome.map((s) => ({
      key: `o${s.id}`,
      href: `/sessoes/${s.id}`,
      icon: <Clock />,
      who: s.patient.name,
      what: 'Sessão sem desfecho',
      when: ddmm(s.startsAt),
    })),
    ...missingEvolution.map((s) => ({
      key: `e${s.id}`,
      href: `/sessoes/${s.id}`,
      icon: <ClipboardPen />,
      who: s.patient.name,
      what: 'Evolução a escrever',
      when: ddmm(s.startsAt),
    })),
    ...ending.map(({ p, u }) => ({
      key: `p${p.id}`,
      href: `/pacientes/${p.patient.id}?aba=financeiro`,
      icon: <PackageIcon />,
      who: p.patient.name,
      what: 'Pacote acabando',
      when: (
        <>
          <span className="figure">{u.remaining}</span> restante{u.remaining === 1 ? '' : 's'}
        </>
      ),
    })),
    ...inactive.slice(0, 6).map((p) => ({
      key: `i${p.id}`,
      href: `/pacientes/${p.id}`,
      icon: <UserX />,
      who: p.name,
      what: 'Sem retorno há 30 dias ou mais',
      when: ddmm(p.sessions[0].startsAt),
    })),
    ...birthdays.map((p) => ({
      key: `b${p.id}`,
      href: `/pacientes/${p.id}`,
      icon: <Cake />,
      who: p.name,
      what: 'Aniversário',
      when: (
        <span className="figure">
          {p.birthDate!.toISOString().slice(8, 10)}/{p.birthDate!.toISOString().slice(5, 7)}
        </span>
      ),
    })),
  ];

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <h1 className="text-[15px] text-muted-foreground first-letter:uppercase">{fmtDayISO(today, "EEEE, d 'de' MMMM")}</h1>
        <p className="text-sm text-subtle">
          {active.length} atendimento{active.length === 1 ? '' : 's'} · {doneToday} feito{doneToday === 1 ? '' : 's'}
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          {next ? (
            <section aria-labelledby="proximo" className="rounded-2xl border bg-card p-5 md:p-6">
              <p className="text-sm text-muted-foreground">
                {next.startsAt <= now ? 'Em atendimento' : 'Próximo'} ·{' '}
                {nextIsToday ? (
                  until(now, next.startsAt)
                ) : (
                  <span className="first-letter:uppercase">
                    {fmtLocal(next.startsAt, 'yyyy-MM-dd') === addDaysISO(today, 1) ? 'amanhã' : fmtLocal(next.startsAt, "EEEE, d 'de' MMM")}
                  </span>
                )}
              </p>
              <div className="mt-2 flex flex-wrap items-end gap-x-5 gap-y-1">
                <span className="figure text-[56px] font-medium leading-none tracking-[-0.03em]">{fmtTime(next.startsAt)}</span>
                <span className="pb-1 text-sm text-subtle">{next.durationMinutes} min</span>
              </div>
              <h2 id="proximo" className="mt-3 text-2xl font-bold">
                {next.patient.name}
              </h2>
              <p className="mt-0.5 line-clamp-2 text-[15px] text-muted-foreground">
                {next.diagnosis ?? 'Sem avaliação'}
                {next.lastEvolution?.painLevel != null && ` · dor ${next.lastEvolution.painLevel}/10 na última`}
              </p>
              {next.packageNumber && next.packageTotal ? (
                <div className="mt-5 space-y-2">
                  <PackageTape
                    total={next.packageTotal}
                    used={next.packageUsedBefore}
                    scheduled={next.packageNumber - 1 - next.packageUsedBefore}
                    current={next.packageNumber}
                  />
                  <p className="flex justify-between text-[13px] text-muted-foreground">
                    <span>
                      Sessão {next.packageNumber} de {next.packageTotal}
                    </span>
                    <span>
                      <span className="figure">{next.packageTotal - next.packageNumber}</span> depois desta
                    </span>
                  </p>
                </div>
              ) : (
                <p className="mt-5 inline-flex h-7 items-center rounded-full bg-accent-muted px-3 text-[13px] text-accent-muted-foreground">
                  Sessão avulsa
                </p>
              )}
              <div className="mt-5 flex gap-2">
                <Button asChild className="flex-1 sm:flex-none">
                  <Link href={`/sessoes/${next.id}`}>Abrir sessão</Link>
                </Button>
                {nextWa && (
                  <Button asChild variant="outline" className="flex-1 sm:flex-none">
                    <a href={nextWa} target="_blank" rel="noopener noreferrer">
                      <MessageCircle /> WhatsApp
                    </a>
                  </Button>
                )}
              </div>
            </section>
          ) : (
            <section className="rounded-2xl border bg-card p-5 md:p-6">
              <p className="text-sm text-muted-foreground">{sessions.length ? 'Atendimentos do dia encerrados' : 'Nenhum atendimento hoje'}</p>
              <p className="mt-2 text-xl font-bold">{sessions.length ? 'Confira os desfechos e as evoluções' : 'Agenda livre'}</p>
              <div className="mt-4 flex gap-2">
                <Button asChild variant="outline">
                  <Link href="/agenda">Abrir agenda</Link>
                </Button>
                <Button asChild variant="ghost">
                  <Link href={`/lembretes?d=${addDaysISO(today, 1)}`}>
                    <MessageCircle /> Lembrar amanhã
                  </Link>
                </Button>
              </div>
            </section>
          )}

          {sessions.length > 0 && (
            <section aria-labelledby="dia" className="rounded-2xl border bg-card p-4 md:p-5">
              <div className="mb-2 flex items-center justify-between">
                <h2 id="dia" className="text-[15px] font-bold">
                  Dia
                </h2>
                <div className="flex gap-1">
                  <Button asChild variant="ghost" size="sm">
                    <Link href={`/lembretes?d=${addDaysISO(today, 1)}`}>
                      <MessageCircle /> Lembrar amanhã
                    </Link>
                  </Button>
                  <Button asChild variant="ghost" size="sm">
                    <Link href="/agenda">Agenda</Link>
                  </Button>
                </div>
              </div>
              <DayTape sessions={sessions} now={now} showNow />
              {unconfirmed > 0 && (
                <p className="mt-3 text-[13px] text-muted-foreground">
                  {unconfirmed} sem confirmação ·{' '}
                  <Link href={`/lembretes?d=${today}`} className="text-primary underline-offset-4 hover:underline">
                    mandar lembrete
                  </Link>
                </p>
              )}
            </section>
          )}
        </div>

        <aside className="space-y-4">
          {requests.length > 0 && (
            <section aria-labelledby="pedidos" className="rounded-2xl border bg-card">
              <h2 id="pedidos" className="flex items-center gap-2 px-4 pb-1 pt-4 text-[15px] font-bold">
                Pedidos online
                <span className="figure ml-auto text-sm font-normal text-subtle">{requests.length}</span>
              </h2>
              <ul className="divide-y pb-1">
                {requests.map((r) => {
                  const wa = waLink(
                    r.patient.phone,
                    `Olá, ${r.patient.name.split(' ')[0]}! Sua sessão ${fmtLocal(r.startsAt, "EEEE, dd/MM 'às' HH:mm")} está confirmada.`,
                  );
                  return (
                    <li key={r.id} className="space-y-2.5 px-4 py-3">
                      <Link href={`/sessoes/${r.id}`} className="block rounded-lg hover:text-primary">
                        <span className="block truncate font-bold">{r.patient.name}</span>
                        <span className="block text-[13px] text-muted-foreground">
                          <span className="first-letter:uppercase">{fmtLocal(r.startsAt, 'EEE dd/MM')}</span> às{' '}
                          <span className="figure">{fmtTime(r.startsAt)}</span>
                          {!r.patient.cpf && ' · paciente novo'}
                        </span>
                      </Link>
                      <div className="flex gap-2">
                        <form action={approveRequest.bind(null, r.id)} className="flex-1">
                          <Submit size="sm" className="w-full">
                            Aceitar
                          </Submit>
                        </form>
                        <form action={declineRequest.bind(null, r.id)}>
                          <Submit size="sm" variant="ghost">
                            Recusar
                          </Submit>
                        </form>
                        {wa && (
                          <Button asChild size="icon-sm" variant="outline" aria-label={`WhatsApp de ${r.patient.name}`}>
                            <a href={wa} target="_blank" rel="noopener noreferrer">
                              <MessageCircle />
                            </a>
                          </Button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {(overdue._count ?? 0) > 0 && (
            <Link
              href="/financeiro"
              className="flex min-h-12 items-center gap-3 rounded-2xl bg-warning-muted px-4 text-[15px] text-warning transition-[filter] duration-150 hover:brightness-[0.98]"
            >
              <AlertTriangle className="size-[18px] stroke-[1.75]" aria-hidden />
              <span className="flex-1">
                {overdue._count} cobrança{overdue._count === 1 ? '' : 's'} em atraso
              </span>
              <span className="figure">{formatMoney(overdue._sum.amountCents ?? 0)}</span>
            </Link>
          )}

          {/* Pendências: uma lista só, cada linha diz o tipo, o paciente e quando. */}
          {pending.length === 0 ? (
            <p className="rounded-2xl border border-dashed px-4 py-6 text-center text-[15px] text-muted-foreground">Nada pendente. Prontuários em dia.</p>
          ) : (
            <section aria-labelledby="pendencias" className="rounded-2xl border bg-card">
              <h2 id="pendencias" className="flex items-center gap-2 px-4 pb-1 pt-4 text-[15px] font-bold">
                Pendências
                <span className="figure ml-auto text-sm font-normal text-subtle">{pending.length}</span>
              </h2>
              <ul className="pb-2">
                {pending.map((r) => (
                  <li key={r.key}>
                    <Link href={r.href} className="flex min-h-12 items-center gap-3 px-4 py-2 transition-colors duration-150 hover:bg-muted">
                      <span className="[&_svg]:size-[18px] [&_svg]:stroke-[1.75] [&_svg]:text-subtle" aria-hidden>
                        {r.icon}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{r.who}</span>
                        <span className="block truncate text-[13px] text-muted-foreground">{r.what}</span>
                      </span>
                      <span className="shrink-0 text-[13px] text-muted-foreground">{r.when}</span>
                      <ChevronRight className="size-4 shrink-0 text-subtle" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="mes" className="rounded-2xl border bg-card p-4">
            <h2 id="mes" className="text-[15px] font-bold first-letter:uppercase">
              {fmtDayISO(today, 'MMMM')}
            </h2>
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3">
              {[
                ['Sessões feitas', String(monthDone)],
                ['Presença', attendanceRate == null ? '—' : `${attendanceRate}%`],
                ['Recebido', formatMoney(monthRevenue._sum.amountCents ?? 0)],
                ['Em atraso', formatMoney(overdue._sum.amountCents ?? 0)],
              ].map(([l, v]) => (
                <div key={l}>
                  <dt className="text-[13px] text-muted-foreground">{l}</dt>
                  <dd className="figure text-lg">{v}</dd>
                </div>
              ))}
            </dl>
          </section>
        </aside>
      </div>
    </div>
  );
}
