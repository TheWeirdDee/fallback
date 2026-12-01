'use client';
import * as React from 'react';
import Link from 'next/link';
import { ArrowRight, Menu, X } from 'lucide-react';
import { Logo } from '@fallback/ui';

const NAV = [
  { href: '/#how-it-works', label: 'How it works' },
  { href: '/#ecosystem', label: 'Built on TapeOut' },
  { href: '/#use-cases', label: 'Use cases' },
  { href: '/#pricing', label: 'Pricing' },
];

const pill = 'min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 text-[0.95rem] font-semibold no-underline transition-colors';

export function SiteHeader({ recoveryOrigin }: { recoveryOrigin: string }) {
  const [open, setOpen] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header
      className={`on-night sticky top-0 z-40 border-b text-on-night transition-[background-color,border-color] duration-300 ${
        scrolled || open ? 'border-hair bg-void/85 backdrop-blur-xl' : 'border-transparent bg-void'
      }`}
    >
      <div className="mx-auto flex h-[4.5rem] w-full max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
        <div className="flex items-center gap-8 xl:gap-10">
          <Link href="/" className="inline-flex min-h-11 items-center text-on-night no-underline" aria-label="Fallback home">
            <Logo className="font-display text-xl [&_svg]:text-accent-night" />
          </Link>
          <nav aria-label="Product" className="hidden lg:block">
            <ul className="flex items-center">
              {NAV.map((n) => (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    className="inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-3.5 text-[0.95rem] font-medium text-on-night-muted no-underline transition-colors hover:text-on-night"
                  >
                    {n.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="flex items-center gap-2">
          <a href={recoveryOrigin} className="hidden min-h-11 items-center whitespace-nowrap px-3 text-[0.95rem] font-medium text-on-night-muted no-underline hover:text-on-night xl:inline-flex">
            Have a recovery link?
          </a>
          <Link href="/login" className={`${pill} hidden border border-hair-strong text-on-night hover:bg-void-3 sm:inline-flex`}>
            Operator sign-in
          </Link>
          <Link href="/#get-started" className={`${pill} hidden bg-accent-night text-void hover:bg-accent-night-hover sm:inline-flex`}>
            Get started
          </Link>
          <button
            type="button"
            className="inline-flex size-11 items-center justify-center rounded-full border border-hair-strong text-on-night lg:hidden"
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
        <nav id="site-menu" aria-label="Product (mobile)" className="border-t border-hair px-5 pb-6 pt-2 lg:hidden">
          <ul className="flex flex-col">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  onClick={() => setOpen(false)}
                  className="flex min-h-14 items-center justify-between border-b border-hair font-display text-xl font-semibold text-on-night no-underline"
                >
                  {n.label} <ArrowRight aria-hidden className="size-4 text-dim" />
                </Link>
              </li>
            ))}
            <li>
              <a href={recoveryOrigin} className="flex min-h-14 items-center justify-between border-b border-hair font-display text-xl font-semibold text-on-night no-underline">
                Have a recovery link? <ArrowRight aria-hidden className="size-4 text-dim" />
              </a>
            </li>
          </ul>
          <div className="mt-6 flex flex-col gap-3 sm:hidden">
            <Link href="/#get-started" onClick={() => setOpen(false)} className={`${pill} flex min-h-12 bg-accent-night text-void`}>
              Get started
            </Link>
            <Link href="/login" className={`${pill} flex min-h-12 border border-hair-strong text-on-night`}>
              Operator sign-in
            </Link>
          </div>
        </nav>
      ) : null}
    </header>
  );
}
