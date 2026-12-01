const ITEMS = [
  'X Layer · chain 196',
  'TapeOut DeWEB SiteRegistry',
  'TapeOut circuits and containers',
  'TapeKit kernel · pinned 37c617e',
  'SHA-256 manifest on chain',
  'EIP-191 signed approvals',
  'Two independent node operators',
  'Sandboxed recovery viewer',
  'No wallet for visitors',
];

/** What Fallback is built on, as a slow ticker. The second copy is decorative; with reduced motion the strip stands still. */
export function Marquee() {
  const row = (hidden: boolean) => (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0 items-center gap-10 pr-10">
      {ITEMS.map((t) => (
        <li key={t} className="flex items-center gap-10 whitespace-nowrap font-mono text-[0.875rem] uppercase tracking-[0.16em] text-on-night-muted">
          {t}
          <span aria-hidden className="size-1 rounded-full bg-accent-night/60" />
        </li>
      ))}
    </ul>
  );
  return (
    <section aria-label="What Fallback is built on" className="border-y border-hair bg-void-2/60 py-5">
      <div className="flex overflow-hidden [mask-image:linear-gradient(to_right,transparent,#000_8%,#000_92%,transparent)]">
        <div className="flex animate-[marquee_48s_linear_infinite] hover:[animation-play-state:paused]">
          {row(false)}
          {row(true)}
        </div>
      </div>
    </section>
  );
}
