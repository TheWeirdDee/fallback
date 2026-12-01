'use client';
import * as React from 'react';
import gsap from 'gsap';
import { CircleCheck, CircleHelp, Link2Off } from 'lucide-react';

const OUTCOMES = [
  {
    id: 'match',
    label: 'Files match',
    Icon: CircleCheck,
    tone: 'text-success-night',
    title: 'Every file is the one you approved.',
    body: 'The page shows who signed the approval, when it checked, and a button to open the static copy. Nothing opens unless the match is complete and exact.',
    img: {
      src: '/preview/visitor-match.png',
      w: 390,
      h: 1577,
      alt: 'Recovery page on a phone showing “Files match the recorded manifest”, the signing address, and an “Open recovery version” button.',
    },
  },
  {
    id: 'unavailable',
    label: 'Can’t confirm',
    Icon: CircleHelp,
    tone: 'text-warn-night',
    title: 'If the check can’t finish, it says so.',
    body: 'When nodes disagree, are unreachable or answer for the wrong chain, visitors see “Verification unavailable” and a retry. It is never shown as a pass.',
    img: {
      src: '/preview/visitor-unavailable.png',
      w: 360,
      h: 1629,
      alt: 'Recovery page on a phone showing “Verification unavailable: a node reported the wrong chain”, with a “Check again” button.',
    },
  },
  {
    id: 'invalid',
    label: 'Bad link',
    Icon: Link2Off,
    tone: 'text-danger-night',
    title: 'Damaged or forged links are refused.',
    body: 'A link that was edited, truncated or signed for another release fails before anything is shown, and the visitor is told to ask the publisher again.',
    img: { src: '/preview/visitor-invalid.png', w: 390, h: 1252, alt: 'Recovery page on a phone showing “This link cannot be used: this is not a valid recovery link”.' },
  },
] as const;

/** Three real outcomes of the recovery page, as an accessible tab set (arrow keys move between tabs). */
export function OutcomeTabs() {
  const [active, setActive] = React.useState(0);
  const tabs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const panel = React.useRef<HTMLDivElement>(null);
  const shot = React.useRef<HTMLElement>(null);

  const select = (i: number, focus = false) => {
    const n = (i + OUTCOMES.length) % OUTCOMES.length;
    setActive(n);
    if (focus) tabs.current[n]?.focus();
  };

  React.useEffect(() => {
    if (!panel.current || document.documentElement.getAttribute('data-motion') !== 'on') return;
    const tl = gsap
      .timeline()
      .fromTo(panel.current.querySelectorAll('[data-anim]'), { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.55, stagger: 0.06, ease: 'power3.out' })
      .fromTo(shot.current?.querySelector('[data-shot]') ?? [], { autoAlpha: 0, scale: 1.03 }, { autoAlpha: 1, scale: 1, duration: 0.6, ease: 'power2.out' }, 0);
    return () => {
      tl.kill();
    };
  }, [active]);

  const o = OUTCOMES[active]!;
  return (
    <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[1fr_minmax(0,22rem)] lg:gap-16">
      <div>
        <div role="tablist" aria-label="Recovery page outcomes" className="grid w-full grid-cols-3 gap-1 rounded-full border border-hair-strong bg-void-2 p-1 sm:inline-flex sm:w-auto">
          {OUTCOMES.map((t, i) => (
            <button
              key={t.id}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              id={`outcome-tab-${t.id}`}
              role="tab"
              type="button"
              aria-selected={i === active}
              aria-controls="outcome-panel"
              tabIndex={i === active ? 0 : -1}
              onClick={() => select(i)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight') select(i + 1, true);
                else if (e.key === 'ArrowLeft') select(i - 1, true);
                else if (e.key === 'Home') select(0, true);
                else if (e.key === 'End') select(OUTCOMES.length - 1, true);
              }}
              className={`inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full px-2 text-[0.85rem] font-medium transition-colors sm:px-4 sm:text-[0.95rem] ${
                i === active ? 'bg-on-night text-void' : 'text-on-night-muted hover:text-on-night'
              }`}
            >
              <t.Icon aria-hidden className="hidden size-4 sm:block" />
              {t.label}
            </button>
          ))}
        </div>
        <div ref={panel} id="outcome-panel" role="tabpanel" aria-labelledby={`outcome-tab-${o.id}`} className="mt-10 min-h-[10rem]">
          <p data-anim className={`font-mono text-sm uppercase tracking-[0.16em] ${o.tone}`}>
            {o.label}
          </p>
          <h3 data-anim className="mt-3 font-display text-3xl font-semibold tracking-tight text-on-night sm:text-4xl">
            {o.title}
          </h3>
          <p data-anim className="mt-4 max-w-xl text-lg leading-relaxed text-on-night-muted">
            {o.body}
          </p>
        </div>
      </div>
      <figure ref={shot} className="mx-auto w-full max-w-[20rem]">
        <div className="relative overflow-hidden rounded-[2.4rem] border border-hair-strong bg-void-3 p-2.5 shadow-[0_40px_100px_-30px_rgba(0,0,0,0.8)]">
          <div className="overflow-hidden rounded-[1.9rem] bg-surface">
            <img key={o.id} data-shot src={o.img.src} width={o.img.w} height={o.img.h} alt={o.img.alt} decoding="async" className="h-[34rem] w-full object-cover object-top" />
          </div>
        </div>
        <figcaption className="mt-4 text-center font-mono text-[0.875rem] text-dim">Real screenshots of the recovery page, taken in the local test environment.</figcaption>
      </figure>
    </div>
  );
}
