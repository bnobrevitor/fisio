'use client';

import { ChevronRight, Search } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { PackageTape } from '@/components/tape';
import { Input } from '@/components/ui/input';

const norm = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

export type PatientRow = {
  id: string;
  name: string;
  phone: string;
  age: number | null;
  diagnosis: string | null;
  pkg: { total: number; used: number; scheduled: number } | null;
};

// Filtro no navegador para o nome do paciente não ir para a URL/logs.
// shortcut: carrega todos os pacientes ativos; trocar por busca no servidor se passar de ~2000.
export function PatientList({ patients }: { patients: PatientRow[] }) {
  const [q, setQ] = useState('');
  const list = q ? patients.filter((p) => norm(p.name).includes(norm(q)) || p.phone.includes(q)) : patients;
  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 stroke-[1.75] text-subtle" aria-hidden />
        <Input
          type="search"
          placeholder="Nome ou telefone"
          aria-label="Buscar paciente"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="pl-10"
        />
      </div>
      {list.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-6 text-center text-muted-foreground">
          {patients.length ? 'Nenhum paciente com esse nome ou telefone' : 'Nenhum paciente cadastrado'}
        </p>
      ) : (
        <ul className="divide-y rounded-2xl border bg-card">
          {list.map((p) => (
            <li key={p.id}>
              <Link
                href={`/pacientes/${p.id}`}
                className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-4 py-3.5 transition-colors duration-150 hover:bg-muted/60 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto]"
              >
                <span className="min-w-0">
                  <span className="block truncate font-bold">{p.name}</span>
                  <span className="block truncate text-sm text-muted-foreground">
                    {[p.age != null && `${p.age} anos`, p.diagnosis ?? 'Sem avaliação'].filter(Boolean).join(' · ')}
                  </span>
                </span>
                {p.pkg && (
                  <span className="col-span-2 row-start-2 flex min-w-0 items-center gap-3 md:col-span-1 md:row-start-auto">
                    <PackageTape total={p.pkg.total} used={p.pkg.used} scheduled={p.pkg.scheduled} className="max-w-48 flex-1" />
                    <span className="figure shrink-0 text-[13px] text-muted-foreground">
                      {p.pkg.used}/{p.pkg.total}
                    </span>
                  </span>
                )}
                <ChevronRight className="col-start-2 row-start-1 size-4 text-subtle md:col-start-3" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
