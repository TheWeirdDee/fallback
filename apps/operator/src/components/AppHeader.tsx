'use client';
import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { Logo, cn } from '@fallback/ui';
import { SessionControl } from './SessionControl';

const NAV = [
  { href: '/app', label: 'Releases', match: (p: string) => p === '/app' || p.startsWith('/app/releases') },
  { href: '/app/drill', label: 'Recovery drill', match: (p: string) => p.startsWith('/app/drill') },
  { href: '/how-it-works', label: 'How recovery works', match: () => false },
  { href: '/app/settings', label: 'Settings', match: (p: string) => p.startsWith('/app/settings') },
];

export function AppHeader({ operator, operatorConfigured }: { operator: string | null; operatorConfigured: boolean }) {
  const pathname = usePathname();
  // menu is open only for the path it was opened on, so navigating closes it without an effect
  const [openPath, setOpenPath] = React.useState<string | null>(null);
  const open = openPath === pathname;
  const setOpen = (v: boolean | ((o: boolean) => boolean)) => setOpenPath((cur) => ((typeof v === 'function' ? v(cur === pathname) : v) ? pathname : null));
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenPath(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const links = (
    <ul className="flex flex-col gap-1 md:flex-row md:items-center md:gap-1">
      {NAV.map((n) => {
        const active = n.match(pathname);
        return (
          <li key={n.href}>
            <Link
              href={n.href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'inline-flex min-h-11 w-full items-center rounded-md px-3 text-sm font-medium no-underline md:w-auto',
                active ? 'bg-raised text-ink' : 'text-muted hover:bg-raised hover:text-ink',
              )}
            >
              {n.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );

  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/app" className="inline-flex min-h-11 items-center text-ink no-underline" aria-label="Fallback operator home">
            <Logo />
          </Link>
          <nav aria-label="Primary" className="hidden md:block">
            {operator ? links : null}
          </nav>
        </div>
        <div className="flex items-center gap-2">
          <SessionControl operator={operator} configured={operatorConfigured} />
          {operator ? (
            <button
              type="button"
              className="inline-flex size-11 items-center justify-center rounded-md border border-control md:hidden"
              aria-expanded={open}
              aria-controls="mobile-nav"
              aria-label={open ? 'Close menu' : 'Open menu'}
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <X aria-hidden className="size-5" /> : <Menu aria-hidden className="size-5" />}
            </button>
          ) : null}
        </div>
      </div>
      {operator && open ? (
        <nav id="mobile-nav" aria-label="Primary mobile" className="border-t border-line px-4 py-2 md:hidden">
          {links}
        </nav>
      ) : null}
    </header>
  );
}
