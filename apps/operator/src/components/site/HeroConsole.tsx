'use client';
import * as React from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Check, Link2, Lock, RotateCw, ServerCrash } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

const CHECKS = [
  ['Read the release from X Layer', 'chain 196'],
  ['Two node operators return the same bytes', 'quorum 2/2'],
  ['Every read pinned to one block', 'no mixing'],
  ['index.html · app.js · style.css · 2 more', '5/5 SHA-256'],
  ['Approval signature checked', 'EIP-191'],
] as const;

/**
 * An illustration of the failover a visitor goes through, played as a loop: the normal site fails, the visitor opens the
 * recovery link, their browser checks the release against X Layer, and only then offers the copy. It is decorative
 * (aria-hidden); the figcaption says the same thing in words. With reduced motion it shows the final, verified frame.
 */
export function HeroConsole() {
  const root = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const el = root.current;
    if (!el || document.documentElement.getAttribute('data-motion') !== 'on') return;
    const q = gsap.utils.selector(el);
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.6, defaults: { ease: 'power2.out' } });
      tl.set(q('[data-phase="recover"]'), { autoAlpha: 0 })
        .set(q('[data-phase="down"]'), { autoAlpha: 0 })
        .set(q('[data-phase="loading"]'), { autoAlpha: 1 })
        .set(q('[data-url="normal"]'), { autoAlpha: 1, y: 0 })
        .set(q('[data-url="recover"]'), { autoAlpha: 0, y: 8 })
        .set(q('[data-check]'), { autoAlpha: 0, x: -10 })
        .set(q('[data-check-icon]'), { scale: 0 })
        .set(q('[data-verdict]'), { autoAlpha: 0, y: 12 })
        .set(q('[data-cursor]'), { autoAlpha: 0, x: 40, y: 40 })
        // 1. the normal site tries to load
        .fromTo(q('[data-skel]'), { scaleX: 0.2, transformOrigin: 'left' }, { scaleX: 1, duration: 0.9, stagger: 0.08, ease: 'power1.inOut' })
        // 2. it fails
        .to(q('[data-phase="loading"]'), { autoAlpha: 0, duration: 0.2 }, '+=0.2')
        .to(q('[data-phase="down"]'), { autoAlpha: 1, duration: 0.3 })
        .fromTo(q('[data-glitch]'), { x: -6 }, { x: 0, duration: 0.5, ease: 'elastic.out(1.2, 0.3)' }, '<')
        // 3. the visitor opens the link they were given in advance
        .to(q('[data-cursor]'), { autoAlpha: 1, x: 0, y: 0, duration: 0.7, ease: 'power3.inOut' }, '+=0.9')
        .to(q('[data-recovery-chip]'), { scale: 0.94, duration: 0.12, yoyo: true, repeat: 1 })
        .to(q('[data-cursor]'), { autoAlpha: 0, duration: 0.25 })
        .to(q('[data-url="normal"]'), { autoAlpha: 0, y: -8, duration: 0.3 }, '<')
        .to(q('[data-url="recover"]'), { autoAlpha: 1, y: 0, duration: 0.3 }, '<0.1')
        .to(q('[data-phase="down"]'), { autoAlpha: 0, duration: 0.25 }, '<')
        .to(q('[data-phase="recover"]'), { autoAlpha: 1, duration: 0.3 })
        // 4. the browser checks, one line at a time
        .to(q('[data-check]'), { autoAlpha: 1, x: 0, duration: 0.35, stagger: 0.42 })
        .to(q('[data-check-icon]'), { scale: 1, duration: 0.3, stagger: 0.42, ease: 'back.out(3)' }, '<0.25')
        // 5. only an exact match opens the copy
        .to(q('[data-verdict]'), { autoAlpha: 1, y: 0, duration: 0.5 }, '+=0.15')
        .to({}, { duration: 2.6 });
      ScrollTrigger.create({ trigger: el, start: 'top bottom', end: 'bottom top', onToggle: (s) => (s.isActive ? tl.play() : tl.pause()) });
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <figure className="relative w-full">
      <div ref={root} data-hero-console aria-hidden className="relative overflow-hidden rounded-2xl border border-hair-strong bg-void-2 shadow-[0_40px_120px_-40px_rgba(127,214,206,0.35)]">
        {/* window chrome */}
        <div className="flex items-center gap-3 border-b border-hair px-4 py-3">
          <div className="flex gap-1.5">
            <span className="size-2.5 rounded-full bg-hair-strong" />
            <span className="size-2.5 rounded-full bg-hair-strong" />
            <span className="size-2.5 rounded-full bg-hair-strong" />
          </div>
          <div className="relative h-8 min-w-0 flex-1 rounded-md border border-hair bg-void px-3 font-mono text-[0.75rem] leading-8 text-on-night-muted">
            <span data-url="normal" className="invisible absolute inset-x-3 flex items-center gap-2 truncate opacity-0">
              <Lock className="size-3 shrink-0" /> app.yourproject.xyz
            </span>
            <span data-url="recover" className="absolute inset-x-3 flex items-center gap-2 truncate text-accent-night">
              <Link2 className="size-3 shrink-0" /> recover.yourproject.xyz/r#a9f3…
            </span>
          </div>
          <RotateCw className="size-4 text-dim" />
        </div>

        <div className="relative h-[27rem] sm:h-[24rem]">
          {/* phase: loading */}
          <div data-phase="loading" className="invisible absolute inset-0 space-y-3 p-6 opacity-0">
            <div data-skel className="h-6 w-2/3 rounded bg-void-3" />
            <div data-skel className="h-3 w-full rounded bg-void-3" />
            <div data-skel className="h-3 w-5/6 rounded bg-void-3" />
            <div data-skel className="h-3 w-4/6 rounded bg-void-3" />
            <div data-skel className="mt-6 h-28 w-full rounded-lg bg-void-3" />
          </div>

          {/* phase: the normal site is down */}
          <div data-phase="down" className="invisible absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center opacity-0">
            <div data-glitch className="flex items-center gap-3">
              <ServerCrash className="size-8 text-danger-night" />
              <span className="font-display text-6xl font-semibold tracking-tight text-on-night">502</span>
            </div>
            <p className="font-mono text-sm text-danger-night">Bad gateway · the host is not responding</p>
            <div className="mt-4 flex items-center gap-3 rounded-full border border-hair-strong bg-void px-4 py-2 text-sm text-on-night-muted">
              Saved from the team’s status post:
              <span data-recovery-chip className="inline-flex items-center gap-1.5 rounded-full bg-accent-night px-3 py-1 font-medium text-void">
                <Link2 className="size-3.5" /> Recovery link
              </span>
            </div>
            <svg data-cursor viewBox="0 0 24 24" className="pointer-events-none absolute bottom-[4.2rem] right-[30%] size-6 fill-on-night stroke-void" strokeWidth="1.5">
              <path d="M4 3l7 17 2.5-7.5L21 10z" />
            </svg>
          </div>

          {/* phase: the recovery page checks, then opens */}
          <div data-phase="recover" className="absolute inset-0 flex flex-col p-6">
            <p className="font-mono text-[0.7rem] uppercase tracking-[0.18em] text-dim">Recovery page · checking in your browser</p>
            <ul className="mt-4 space-y-2.5">
              {CHECKS.map(([t, m]) => (
                <li key={t} data-check className="flex items-center gap-3 text-[0.9rem] text-on-night">
                  <span data-check-icon className="flex size-5 shrink-0 items-center justify-center rounded-full bg-success-night/15 text-success-night">
                    <Check className="size-3.5" strokeWidth={3} />
                  </span>
                  <span className="min-w-0 flex-1 truncate">{t}</span>
                  <span className="hidden shrink-0 font-mono text-[0.7rem] text-dim sm:inline">{m}</span>
                </li>
              ))}
            </ul>
            <div data-verdict className="mt-auto flex flex-wrap items-center justify-between gap-3 rounded-xl border border-success-night/40 bg-success-night/10 p-4">
              <div>
                <p className="font-medium text-success-night">Files match the recorded manifest</p>
                <p className="text-sm text-on-night-muted">Approved release 1.4.0 · static copy</p>
              </div>
              <span className="rounded-md bg-accent-night px-3 py-1.5 text-sm font-medium text-void">Open the copy</span>
            </div>
          </div>
        </div>
      </div>
      <figcaption className="mt-4 font-mono text-[0.875rem] leading-relaxed text-dim">
        Illustration: the normal site fails, the visitor opens the recovery link shared in advance, and their browser checks every file against X Layer before showing anything.
      </figcaption>
    </figure>
  );
}
