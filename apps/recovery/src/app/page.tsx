import { CheckCircle2, CircleAlert, CircleHelp, ShieldCheck } from 'lucide-react';
import { LinkEntry } from '@/components/LinkEntry';
import { PRODUCT_URL } from '@/lib/config';

export const metadata = { title: 'Open a recovery link' };

const STEPS = [
  { t: 'Paste the link', d: 'The website’s team gave you a recovery link in advance. Everything that identifies the release is inside it.' },
  { t: 'Your browser checks', d: 'It reads the release’s files from X Layer through more than one independent node, and compares every file with the release the team approved.' },
  { t: 'You get a plain result', d: 'Files match, files differ, or it can’t confirm the release. Only a complete, exact match lets you open the copy.' },
];

const RESULTS = [
  { Icon: CheckCircle2, tone: 'text-success-night', line: 'border-success-night/40', t: 'Files match', d: 'Every file is identical to the approved release. You can open the static copy.' },
  {
    Icon: CircleAlert,
    tone: 'text-danger-night',
    line: 'border-danger-night/40',
    t: 'Files differ',
    d: 'A file was changed, or a file that is not part of the approved release was added. The copy is not opened, and the page lists what differs.',
  },
  {
    Icon: CircleHelp,
    tone: 'text-warn-night',
    line: 'border-warn-night/40',
    t: 'Can’t confirm',
    d: 'Approved files are missing or incomplete on the chain, or the nodes disagreed or could not be reached. That is never treated as a pass. Try again later.',
  },
];

const kicker = 'font-mono text-[0.875rem] uppercase tracking-[0.2em] text-accent-night';

export default function HomePage() {
  return (
    <>
      <section aria-labelledby="entry-h" className="relative isolate border-b border-hair">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,var(--color-hair)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-hair)_1px,transparent_1px)] bg-[size:72px_72px] [mask-image:radial-gradient(ellipse_70%_70%_at_30%_10%,#000_25%,transparent_75%)]"
        />
        <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-10 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-14">
          <div>
            <p className={kicker}>For visitors</p>
            <h1 id="entry-h" className="mt-4 font-display text-5xl font-semibold leading-[0.98] tracking-[-0.04em] sm:text-6xl lg:text-7xl">
              Open a recovery link
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-on-night-muted">
              If a website you rely on is down or behaving strangely, its team may have shared a recovery link with you. This page checks the files behind that link against the release the team
              approved, then lets you open a static copy of the site. No account, wallet or install.
            </p>
            <p className="mt-6 flex max-w-xl items-start gap-3 text-[0.95rem] text-on-night-muted">
              <ShieldCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-accent-night" />
              <span>
                <strong className="font-semibold text-on-night">You need a link from the website’s owner.</strong> This page cannot look a site up by name, and it has nothing to check without a link.
              </span>
            </p>
          </div>
          <div className="rounded-2xl border border-hair-strong bg-surface p-5 text-ink shadow-[0_40px_120px_-40px_rgba(127,214,206,0.35)] sm:p-7">
            <LinkEntry />
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-6xl space-y-16 px-5 py-14 sm:px-8 sm:py-16">
        <section aria-labelledby="steps-h">
          <p className={kicker}>How it works</p>
          <h2 id="steps-h" className="mt-3 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            What happens when you check a link
          </h2>
          <ol className="mt-8 grid grid-cols-1 gap-x-10 gap-y-8 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.t} className="border-t border-hair-strong pt-5">
                <p className="font-mono text-sm text-dim">0{i + 1}</p>
                <h3 className="mt-2 font-display text-xl font-semibold tracking-tight">{s.t}</h3>
                <p className="mt-2 text-base leading-relaxed text-on-night-muted">{s.d}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="results-h">
          <p className={kicker}>Results</p>
          <h2 id="results-h" className="mt-3 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            What you will see
          </h2>
          <ul className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
            {RESULTS.map(({ Icon, tone, line, t, d }) => (
              <li key={t} className={`rounded-2xl border bg-void-2 p-6 ${line}`}>
                <h3 className={`flex items-center gap-2 font-display text-xl font-semibold tracking-tight ${tone}`}>
                  <Icon aria-hidden className="size-5 shrink-0" />
                  {t}
                </h3>
                <p className="mt-2 text-base leading-relaxed text-on-night-muted">{d}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="trust-h" className="grid grid-cols-1 gap-10 border-t border-hair pt-12 md:grid-cols-2">
          <div>
            <h2 id="trust-h" className="font-display text-2xl font-semibold tracking-tight">
              Where to get a link you can rely on
            </h2>
            <p className="mt-3 max-w-prose text-base leading-relaxed text-on-night-muted">
              Use a link the publisher announced through a channel you already trust, such as their documentation or a pinned announcement. Do not use a link from a search result, a reply or a private
              message. This page cannot tell a genuine link from a forged one.
            </p>
          </div>
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-tight">What this page does not do</h2>
            <ul className="mt-3 max-w-prose list-disc space-y-1.5 pl-5 text-base leading-relaxed text-on-night-muted marker:text-dim">
              <li>It opens a static copy only. Features that need the original servers, databases or accounts will not work.</li>
              <li>A match does not mean the code is free of bugs or malicious logic.</li>
              <li>It does not prove the release is the newest one.</li>
            </ul>
            {PRODUCT_URL ? (
              <p className="mt-4">
                <a href={`${PRODUCT_URL}/how-it-works`} className="font-medium text-accent-night">
                  How Fallback works, in full
                </a>
              </p>
            ) : null}
          </div>
        </section>
      </div>
    </>
  );
}
