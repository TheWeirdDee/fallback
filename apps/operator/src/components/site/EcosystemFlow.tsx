import { Boxes, Cpu, Globe, HardDriveUpload, ScanSearch } from 'lucide-react';

const NODES = [
  { Icon: HardDriveUpload, k: 'Your build', v: 'Static files + SHA-256 manifest' },
  { Icon: Cpu, k: 'TapeOut circuit', v: 'Your container, e.g. 27.2.2.tape' },
  { Icon: Boxes, k: 'DeWEB SiteRegistry', v: 'Files and manifest on X Layer' },
  { Icon: ScanSearch, k: 'TapeKit kernel', v: 'Read back via 2+ node operators' },
  { Icon: Globe, k: 'Visitor’s browser', v: 'Re-checks, then opens the copy' },
] as const;

/** The data path, drawn as one line that fills in as the section scrolls (data-draw). Static without motion. */
export function EcosystemFlow() {
  return (
    <div data-draw-scope className="relative">
      {/* horizontal connector (large screens) */}
      <svg aria-hidden className="pointer-events-none absolute inset-x-[10%] top-9 hidden h-2 w-[80%] lg:block" viewBox="0 0 1000 8" preserveAspectRatio="none">
        <path d="M0 4 H1000" stroke="var(--color-hair-strong)" strokeWidth="2" vectorEffect="non-scaling-stroke" fill="none" />
        <path data-draw d="M0 4 H1000" stroke="var(--color-accent-night)" strokeWidth="2" vectorEffect="non-scaling-stroke" fill="none" />
      </svg>
      {/* vertical connector (small screens) */}
      <svg aria-hidden className="pointer-events-none absolute left-[1.6rem] top-10 h-[calc(100%-5rem)] w-2 lg:hidden" viewBox="0 0 8 1000" preserveAspectRatio="none">
        <path d="M4 0 V1000" stroke="var(--color-hair-strong)" strokeWidth="2" vectorEffect="non-scaling-stroke" fill="none" />
        <path data-draw d="M4 0 V1000" stroke="var(--color-accent-night)" strokeWidth="2" vectorEffect="non-scaling-stroke" fill="none" />
      </svg>
      <ol className="relative grid grid-cols-1 gap-8 lg:grid-cols-5 lg:gap-4">
        {NODES.map(({ Icon, k, v }, i) => (
          <li key={k} data-reveal className="flex items-start gap-5 lg:flex-col lg:items-center lg:text-center">
            <span className="relative z-10 flex size-[3.25rem] shrink-0 items-center justify-center rounded-2xl border border-hair-strong bg-void-3 text-accent-night lg:size-[4.5rem]">
              <Icon aria-hidden className="size-5 lg:size-6" />
            </span>
            <div className="pt-1 lg:pt-0">
              <p className="font-mono text-[0.875rem] text-dim">0{i + 1}</p>
              <p className="font-display text-xl font-semibold tracking-tight text-on-night">{k}</p>
              <p className="mt-1 text-[0.95rem] leading-snug text-on-night-muted">{v}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
