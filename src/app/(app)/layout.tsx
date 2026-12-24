import { CalendarDays, Home, Settings, Users, Wallet } from 'lucide-react';

import { NavLink } from '@/components/nav-link';
import { TapeMark } from '@/components/tape';
import { requireUser } from '@/lib/auth';

const items = [
  { href: '/', label: 'Hoje', icon: <Home /> },
  { href: '/agenda', label: 'Agenda', icon: <CalendarDays /> },
  { href: '/pacientes', label: 'Pacientes', icon: <Users /> },
  { href: '/financeiro', label: 'Financeiro', icon: <Wallet /> },
  { href: '/configuracoes', label: 'Ajustes', icon: <Settings /> },
];

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  return (
    <div className="min-h-dvh md:flex">
      <a href="#conteudo" className="sr-only sr-only-focusable">
        Pular para o conteúdo
      </a>
      {/* iPad/desktop: barra lateral num degrau de cinza. Celular: barra inferior fixa. */}
      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-20 flex border-t bg-card pb-[env(safe-area-inset-bottom)] print:hidden md:sticky md:top-0 md:h-dvh md:w-[4.5rem] md:shrink-0 md:flex-col md:gap-0.5 md:border-r md:border-t-0 md:bg-muted md:px-3 md:pb-4 lg:w-56"
      >
        <span className="hidden items-center gap-2.5 px-3 pb-6 pt-6 text-lg font-bold md:flex">
          <TapeMark />
          <span className="md:sr-only lg:not-sr-only">Fisio</span>
        </span>
        {items.map((i) => (
          <NavLink key={i.href} {...i} />
        ))}
      </nav>
      <main id="conteudo" className="mx-auto w-full min-w-0 max-w-6xl flex-1 px-4 pb-28 pt-5 md:px-8 md:pb-12 md:pt-8 print:p-0">
        {children}
      </main>
    </div>
  );
}
