'use client';
import * as React from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { Button, Logo } from '@fallback/ui';

const NAV = [
  { href: '/#problem', label: 'The problem' },
  { href: '/#how-it-works', label: 'How it works' },
  { href: '/#use-cases', label: 'Use cases' },
  { href: '/#limits', label: 'What it can’t do' },
];

export function SiteHeader({ recoveryOrigin }: { recoveryOrigin: string }) {
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/85">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <Link href="/" className="inline-flex min-h-11 items-center text-ink no-underline" aria-label="Fallback home">
            <Logo className="text-lg" />
          </Link>
          <nav aria-label="Product" className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {NAV.map((n) => (
                <li key={n.href}>
                  <Link href={n.href} className="inline-flex min-h-11 items-center rounded-md px-3 text-[0.9375rem] font-medium text-muted no-underline hover:bg-raised hover:text-ink">
                    {n.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="flex items-center gap-2">
          <a href={recoveryOrigin} className="hidden min-h-11 items-center rounded-md px-3 text-[0.9375rem] font-medium text-muted no-underline hover:bg-raised hover:text-ink xl:inline-flex">
            Have a recovery link?
          </a>
          <Button asChild variant="secondary" className="hidden sm:inline-flex">
            <Link href="/login">Operator sign-in</Link>
          </Button>
          <Button asChild className="hidden sm:inline-flex">
            <Link href="/#get-started">Get started</Link>
          </Button>
          <button
            type="button"
            className="inline-flex size-11 items-center justify-center rounded-md border border-control lg:hidden"
            aria-expanded={open}
            aria-controls="site-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X aria-hidden className="size-5" /> : <Menu aria-hidden className="size-5" />}
          </button>
        </div>
      </div>
      {open ? (
        <nav id="site-menu" aria-label="Product (mobile)" className="border-t border-line bg-surface px-4 pb-4 pt-2 lg:hidden">
          <ul className="flex flex-col">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href} onClick={() => setOpen(false)} className="flex min-h-12 items-center border-b border-line text-base font-medium text-ink no-underline">
                  {n.label}
                </Link>
              </li>
            ))}
            <li>
              <a href={recoveryOrigin} className="flex min-h-12 items-center border-b border-line text-base font-medium text-ink no-underline">
                Have a recovery link?
              </a>
            </li>
          </ul>
          <div className="mt-4 flex flex-col gap-3 sm:hidden">
            <Button asChild size="lg">
              <Link href="/#get-started" onClick={() => setOpen(false)}>
                Get started
              </Link>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link href="/login">Operator sign-in</Link>
            </Button>
          </div>
        </nav>
      ) : null}
    </header>
  );
}
