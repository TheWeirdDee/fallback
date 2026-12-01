import { CheckCircle2, CircleAlert, CircleHelp } from 'lucide-react';
import { LinkEntry } from '@/components/LinkEntry';
import { PRODUCT_URL } from '@/lib/config';

export const metadata = { title: 'Open a recovery link' };

const STEPS = [
  { t: 'Paste the link', d: 'The website’s team gave you a recovery link in advance. Everything that identifies the release is inside it.' },
  { t: 'Your browser checks', d: 'It reads the release’s files from the blockchain, using more than one independent node, and compares every file with the release the team approved.' },
  { t: 'You get a plain result', d: 'Files match, files differ, or the check could not be completed. Only a complete, exact match lets you open the copy.' },
];

const RESULTS = [
  { Icon: CheckCircle2, tone: 'border-success-line bg-success-bg text-success', t: 'Files match', d: 'Every file is identical to the approved release. You can open the static copy.' },
  { Icon: CircleAlert, tone: 'border-danger-line bg-danger-bg text-danger', t: 'Files differ', d: 'Something is missing, extra or changed. The copy is not opened, and the page lists what differs.' },
  {
    Icon: CircleHelp,
    tone: 'border-warning-line bg-warning-bg text-warning',
    t: 'Could not be checked',
    d: 'The nodes disagreed or could not be reached. That is never treated as a pass. Try again later.',
  },
];

export default function HomePage() {
  return (
    <>
      <section aria-labelledby="entry-h" className="on-night bg-night text-on-night">
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
          <p className="text-sm font-semibold uppercase tracking-[0.12em] text-accent-night">For visitors</p>
          <h1 id="entry-h" className="mt-3 max-w-3xl text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">
            Open a recovery link
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-on-night-muted">
            If a website you rely on is down or behaving strangely, its team may have shared a recovery link with you. This page checks the files behind that link against the release the team
            approved, then lets you open a static copy of the site. No account, wallet or install.
          </p>
          <div className="mt-8 max-w-2xl rounded-2xl border border-line bg-surface p-5 text-ink shadow-pop sm:p-6">
            <LinkEntry />
          </div>
          <p className="mt-4 max-w-2xl text-[0.9375rem] text-on-night-muted">
            <strong className="font-semibold text-on-night">You need a link from the website’s owner.</strong> This page cannot look a site up by name, and it has nothing to check without a link.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-5xl space-y-16 px-4 py-14 sm:px-6 sm:py-20">
        <section aria-labelledby="steps-h">
          <h2 id="steps-h" className="text-2xl font-semibold tracking-tight sm:text-3xl">
            What happens when you check a link
          </h2>
          <ol className="mt-6 grid gap-4 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.t} className="rounded-2xl border border-line bg-surface p-6">
                <span className="flex size-8 items-center justify-center rounded-full bg-night text-sm font-semibold text-accent-night" aria-hidden>
                  {i + 1}
                </span>
                <h3 className="mt-4 text-lg font-semibold">{s.t}</h3>
                <p className="mt-2 text-base leading-relaxed text-muted">{s.d}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="results-h">
          <h2 id="results-h" className="text-2xl font-semibold tracking-tight sm:text-3xl">
            What you will see
          </h2>
          <ul className="mt-6 grid gap-4 md:grid-cols-3">
            {RESULTS.map(({ Icon, tone, t, d }) => (
              <li key={t} className={`rounded-2xl border p-6 ${tone}`}>
                <h3 className="flex items-center gap-2 text-lg font-semibold">
                  <Icon aria-hidden className="size-5 shrink-0" />
                  {t}
                </h3>
                <p className="mt-2 text-base leading-relaxed text-ink">{d}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="trust-h" className="grid gap-8 md:grid-cols-2">
          <div>
            <h2 id="trust-h" className="text-2xl font-semibold tracking-tight">
              Where to get a link you can rely on
            </h2>
            <p className="mt-3 max-w-prose text-base leading-relaxed text-muted">
              Use a link the publisher announced through a channel you already trust, such as their documentation or a pinned announcement. Do not use a link from a search result, a reply or a private
              message. This page cannot tell a genuine link from a forged one.
            </p>
          </div>
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">What this page does not do</h2>
            <ul className="mt-3 max-w-prose list-disc space-y-1.5 pl-5 text-base leading-relaxed text-muted">
              <li>It opens a static copy only. Features that need the original servers, databases or accounts will not work.</li>
              <li>A match does not mean the code is free of bugs or malicious logic.</li>
              <li>It does not prove the release is the newest one.</li>
            </ul>
            {PRODUCT_URL ? (
              <p className="mt-4">
                <a href={`${PRODUCT_URL}/how-it-works`}>How Fallback works, in full</a>
              </p>
            ) : null}
          </div>
        </section>
      </div>
    </>
  );
}
