import {
  Archive,
  CalendarPlus,
  ClipboardList,
  FileText,
  Gauge,
  MessageCircle,
  Package as PackageIcon,
  Pencil,
  RotateCcw,
} from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { setArchived } from '@/app/actions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatCpf } from '@/lib/domain';
import { ageFrom } from '@/lib/labels';
import { cn } from '@/lib/utils';
import { waLink } from '@/lib/whatsapp';

import { getPatientFull } from './data';
import { DocumentsTab } from './tabs/documents';
import { ExercisesTab } from './tabs/exercises';
import { FinanceTab } from './tabs/finance';
import { RecordTab } from './tabs/record';
import { ScalesTab } from './tabs/scales';
import { SummaryTab } from './tabs/summary';

export const metadata = { title: 'Paciente' };

const TABS = [
  ['resumo', 'Resumo'],
  ['prontuario', 'Prontuário'],
  ['escalas', 'Escalas'],
  ['exercicios', 'Exercícios'],
  ['documentos', 'Documentos'],
  ['financeiro', 'Financeiro'],
] as const;

export default async function Paciente({ params, searchParams }: { params: { id: string }; searchParams: { aba?: string } }) {
  const p = await getPatientFull(params.id);
  if (!p) notFound();
  const tab = TABS.find(([k]) => k === searchParams.aba)?.[0] ?? 'resumo';
  const age = ageFrom(p.birthDate);
  const wa = waLink(p.phone, `Olá, ${p.name.split(' ')[0]}!`);
  const discharged = p.assessments[0]?.kind === 'DISCHARGE';

  return (
    <div className="space-y-5">
      <header className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="flex flex-wrap items-center gap-2 text-[28px] font-bold leading-tight">
              {p.name}
              {p.archivedAt && <Badge variant="outline">Arquivado</Badge>}
              {discharged && <Badge variant="success">De alta</Badge>}
            </h1>
            <p className="mt-1 text-[15px] text-muted-foreground">
              {[age != null && `${age} anos`, p.occupation, p.phone].filter(Boolean).join(' · ')}
              {wa && (
                <a
                  href={wa}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Abrir conversa no WhatsApp"
                  className="ml-1 inline-flex size-9 items-center justify-center rounded-lg align-middle text-primary transition-colors duration-150 hover:bg-muted"
                >
                  <MessageCircle className="size-[18px] stroke-[1.75]" aria-hidden />
                </a>
              )}
              <span className="figure ml-2 text-[13px] text-subtle">{p.cpf ? `CPF ${formatCpf(p.cpf)}` : "CPF a completar"}</span>
            </p>
            {p.guardianName && <p className="text-[15px] text-muted-foreground">Responsável: {p.guardianName}</p>}
          </div>
          {/* Edição e arquivamento ficam à parte, longe das ações do dia a dia. */}
          <div className="flex items-center gap-1">
            <Button asChild variant="ghost" size="sm">
              <Link href={`/pacientes/${p.id}/editar`}>
                <Pencil /> Editar
              </Link>
            </Button>
            <form action={setArchived.bind(null, p.id, !p.archivedAt)}>
              <Button variant="ghost" size="sm" type="submit">
                {p.archivedAt ? <RotateCcw /> : <Archive />} {p.archivedAt ? 'Reativar' : 'Arquivar'}
              </Button>
            </form>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link href={`/pacientes/${p.id}/agendar`}>
              <CalendarPlus /> Agendar
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={`/pacientes/${p.id}/avaliacao`}>
              <ClipboardList /> {p.assessments.length ? 'Reavaliar' : 'Avaliar'}
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={`/pacientes/${p.id}/escalas/nova`}>
              <Gauge /> Escala
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={`/pacientes/${p.id}/pacote`}>
              <PackageIcon /> Pacote
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={`/pacientes/${p.id}/documento`}>
              <FileText /> Documento
            </Link>
          </Button>
        </div>
      </header>

      <nav aria-label="Seções do paciente" className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
        <ul className="flex min-w-max gap-4 border-b">
          {TABS.map(([k, label]) => (
            <li key={k}>
              <Link
                href={`/pacientes/${p.id}${k === 'resumo' ? '' : `?aba=${k}`}`}
                aria-current={tab === k ? 'page' : undefined}
                className={cn(
                  '-mb-px flex min-h-11 items-center border-b-2 text-[15px] transition-colors duration-150',
                  tab === k ? 'border-tape font-bold text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground',
                )}
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {tab === 'resumo' && <SummaryTab p={p} />}
      {tab === 'prontuario' && <RecordTab p={p} />}
      {tab === 'escalas' && <ScalesTab p={p} />}
      {tab === 'exercicios' && <ExercisesTab p={p} />}
      {tab === 'documentos' && <DocumentsTab p={p} />}
      {tab === 'financeiro' && <FinanceTab p={p} />}
    </div>
  );
}
