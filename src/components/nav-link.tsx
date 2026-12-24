'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { cn } from '@/lib/utils';

export function NavLink({ href, label, icon }: { href: string; label: string; icon: React.ReactNode }) {
  const path = usePathname();
  const active =
    href === '/' ? path === '/' : href === '/agenda' ? path.startsWith('/agenda') || path.startsWith('/sessoes') || path === '/lembretes' : path.startsWith(href);
  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      title={label}
      className={cn(
        'flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-xs text-muted-foreground transition-colors duration-150 hover:text-foreground md:min-h-11 md:flex-none md:flex-row md:justify-center lg:min-h-9 lg:justify-start md:gap-2.5 md:rounded-lg md:px-3 md:text-[15px] md:hover:bg-card/60 [&_svg]:size-[18px] [&_svg]:stroke-[1.75]',
        active && 'text-foreground md:bg-card md:shadow-1 [&_svg]:text-tape',
      )}
    >
      {icon}
      <span className="md:sr-only lg:not-sr-only">{label}</span>
    </Link>
  );
}
