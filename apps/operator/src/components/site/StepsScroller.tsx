'use client';
import * as React from 'react';
import { Check, FileCode2, KeyRound, Link2, Megaphone, ScanSearch, Server, Upload } from 'lucide-react';

const mono = 'font-mono text-[0.75rem]';
const Example = () => <span className={`${mono} mb-3 block text-right uppercase tracking-[0.18em] text-dim`}>Example</span>;

function PublishVignette() {
  const rows = [
    ['index.html', '3.1 KB', '9f2c…e41a'],
    ['assets/app.js', '18.4 KB', '0b7d…22c9'],
    ['assets/style.css', '6.0 KB', 'c41e…9a03'],
    ['logo.svg', '1.2 KB', '7aa0…f1d8'],
    ['.fallback/manifest.json', '0.9 KB', '3e55…b6c0'],
  ];
  return (
    <div className="relative rounded-2xl border border-hair-strong bg-void-2 p-5">
      <Example />
      <p className={`${mono} text-on-night-muted`}>build.zip → 5 files · checked</p>
      <table className="mt-4 w-full text-left text-[0.85rem]">
        <tbody>
          {rows.map(([p, size, h]) => (
            <tr key={p} className="border-t border-hair">
              <td className="py-2 pr-3 font-mono text-on-night">{p}</td>
              <td className="py-2 pr-3 text-right font-mono text-dim">{size}</td>
              <td className="hidden py-2 text-right font-mono text-accent-night sm:table-cell">{h}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-4 flex items-center gap-2 text-sm text-on-night-muted">
        <Upload aria-hidden className="size-4 text-accent-night" /> Your wallet writes them to your TapeOut container on X Layer.
      </p>
    </div>
  );
}

function VerifyVignette() {
  return (
    <div className="relative space-y-3 rounded-2xl border border-hair-strong bg-void-2 p-5">
      <Example />
      {['rpc.xlayer.tech', 'xlayer.drpc.org'].map((host) => (
        <div key={host} className="flex items-center gap-3 rounded-xl border border-hair bg-void p-3">
          <Server aria-hidden className="size-4 shrink-0 text-on-night-muted" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-mono text-[0.85rem] text-on-night">{host}</p>
            <p className={`${mono} text-dim`}>pinned block · 5 files re-hashed</p>
          </div>
          <span className={`${mono} text-accent-night`}>3e55…b6c0</span>
        </div>
      ))}
      <p className="flex items-center gap-2 pt-1 text-sm text-success-night">
        <Check aria-hidden className="size-4" strokeWidth={3} /> Both independent operators return identical bytes. Disagreement would mean “cannot confirm”.
      </p>
    </div>
  );
}

function ApproveVignette() {
  return (
    <div className="relative rounded-2xl border border-hair-strong bg-void-2 p-5">
      <Example />
      <p className="flex items-center gap-2 text-sm font-medium text-on-night">
        <KeyRound aria-hidden className="size-4 text-accent-night" /> Signature request
      </p>
      <pre className="mt-4 overflow-x-auto rounded-xl border border-hair bg-void p-4 font-mono text-[0.78rem] leading-relaxed text-on-night-muted">
        {`Fallback release approval
release     1.4.0
container   27.2.2.tape
manifest    0x3e55…b6c0
verified at block (pinned)
nonce       single use`}
      </pre>
      <div className="mt-4 flex justify-end gap-2 text-sm">
        <span className="rounded-md border border-hair-strong px-3 py-1.5 text-on-night-muted">Cancel</span>
        <span className="rounded-md bg-accent-night px-3 py-1.5 font-medium text-void">Sign</span>
      </div>
    </div>
  );
}

function ShareVignette() {
  return (
    <div className="relative rounded-2xl border border-hair-strong bg-void-2 p-5">
      <Example />
      <div className="flex items-center gap-2 rounded-xl border border-accent-night/40 bg-accent-night/10 p-3 font-mono text-[0.8rem] text-accent-night">
        <Link2 aria-hidden className="size-4 shrink-0" />
        <span className="truncate">recover.yourproject.xyz/r#v1.Ab3…</span>
      </div>
      <ul className="mt-4 space-y-2 text-[0.9rem] text-on-night-muted">
        {['Pinned in your docs footer', 'On your status page', 'In a pinned announcement'].map((t) => (
          <li key={t} className="flex items-center gap-2">
            <Megaphone aria-hidden className="size-4 text-dim" /> {t}
          </li>
        ))}
      </ul>
    </div>
  );
}

export const STEPS = [
  {
    t: 'Publish',
    Icon: Upload,
    d: 'Upload your static build. Fallback checks every path and file, writes a deterministic SHA-256 manifest, then your own wallet publishes the files to your TapeOut container on X Layer. Fallback never holds your keys.',
    V: PublishVignette,
  },
  {
    t: 'Verify independently',
    Icon: ScanSearch,
    d: 'A separate reader fetches the files back from the chain through at least two independent node operators, pinned to one block, and recomputes every hash. It never reuses your upload.',
    V: VerifyVignette,
  },
  {
    t: 'Approve',
    Icon: FileCode2,
    d: 'Only after a fresh, exact match can you approve. Your wallet signs the exact release, container and manifest. The signature can’t be replayed for another release.',
    V: ApproveVignette,
  },
  {
    t: 'Share the recovery link',
    Icon: Link2,
    d: 'You get a link to publish before anything goes wrong. It identifies one approved release by its identity and your signature, and opens without your website, the Fallback dashboard, a wallet or an account, for as long as that release’s exact files stay on X Layer. If they change, it says so and refuses to open.',
    V: ShareVignette,
  },
] as const;

/** Desktop: a sticky step rail that follows the panel in view. Small screens: a plain ordered list. Works without motion. */
export function StepsScroller() {
  const [active, setActive] = React.useState(0);
  const panels = React.useRef<Array<HTMLLIElement | null>>([]);

  React.useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.index));
      },
      { rootMargin: '-40% 0px -50% 0px' },
    );
    panels.current.forEach((p) => p && io.observe(p));
    return () => io.disconnect();
  }, []);

  return (
    <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,17rem)_1fr] lg:gap-14">
      <div aria-hidden className="hidden lg:block">
        <div className="sticky top-28">
          <ol className="relative space-y-1 border-l border-hair">
            <span className="absolute -left-px top-0 w-px bg-accent-night transition-all duration-500 ease-out" style={{ height: `${((active + 1) / STEPS.length) * 100}%` }} />
            {STEPS.map((s, i) => (
              <li key={s.t} className={`flex items-baseline gap-4 py-3 pl-6 transition-colors duration-300 ${i === active ? 'text-on-night' : 'text-dim'}`}>
                <span className="font-mono text-sm">0{i + 1}</span>
                <span className="font-display text-2xl font-semibold tracking-tight">{s.t}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <ol className="space-y-12 lg:space-y-16">
        {STEPS.map((s, i) => (
          <li
            key={s.t}
            data-index={i}
            ref={(el) => {
              panels.current[i] = el;
            }}
            className="grid grid-cols-1 gap-6 xl:grid-cols-2 xl:items-center xl:gap-10"
          >
            <div data-reveal>
              <p className="font-mono text-sm text-accent-night">Step 0{i + 1}</p>
              <h3 className="mt-2 font-display text-3xl font-semibold tracking-tight text-on-night sm:text-4xl">{s.t}</h3>
              <p className="mt-4 max-w-xl text-lg leading-relaxed text-on-night-muted">{s.d}</p>
            </div>
            {/* an illustrative mock-up; the step text above says the same in words */}
            <div data-reveal aria-hidden className="max-w-xl xl:max-w-none">
              <s.V />
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
