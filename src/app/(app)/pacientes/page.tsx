import { Plus } from 'lucide-react';
import Link from 'next/link';

import { PatientList } from '@/components/patient-list';
import { Button } from '@/components/ui/button';
import { db } from '@/lib/db';
import { packageUsage } from '@/lib/domain';
import { ageFrom } from '@/lib/labels';

export const metadata = { title: 'Pacientes' };

export default async function Pacientes({ searchParams }: { searchParams: { arquivados?: string } }) {
  const archived = searchParams.arquivados === '1';
  const patients = await db.patient.findMany({
    where: { archivedAt: archived ? { not: null } : null },
    orderBy: { name: 'asc' },
    select: {
      id: true,
      name: true,
      phone: true,
      birthDate: true,
      assessments: { orderBy: { date: 'desc' }, take: 1, select: { diagnosis: true } },
      packages: {
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: { totalSessions: true, sessions: { select: { status: true, noShowCharged: true } } },
      },
    },
  });
  // Dados fixos de cada ficha: idade, diagnóstico numa linha e onde está no pacote.
  const rows = patients.map((p) => {
    const pk = p.packages[0];
    const u = pk && packageUsage(pk.totalSessions, pk.sessions);
    return {
      id: p.id,
      name: p.name,
      phone: p.phone,
      age: ageFrom(p.birthDate),
      diagnosis: p.assessments[0]?.diagnosis ?? null,
      pkg: pk && u ? { total: pk.totalSessions, used: u.used, scheduled: u.scheduled } : null,
    };
  });

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">{archived ? 'Pacientes arquivados' : 'Pacientes'}</h1>
        <Button asChild>
          <Link href="/pacientes/novo">
            <Plus /> Novo paciente
          </Link>
        </Button>
      </header>
      <PatientList patients={rows} />
      <Link href={archived ? '/pacientes' : '/pacientes?arquivados=1'} className="inline-flex min-h-11 items-center text-sm text-primary underline-offset-4 hover:underline">
        {archived ? 'Ver pacientes ativos' : 'Ver arquivados'}
      </Link>
    </div>
  );
}
