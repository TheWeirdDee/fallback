import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowRight, Check, FileCheck2, FileSearch, KeyRound, Link2, ScanSearch, Upload, X } from 'lucide-react';
import { Button } from '@fallback/ui';
import { FailureDiagram } from '@/components/site/FailureDiagram';
import { publicConfig } from '@/lib/server-session';

export const metadata: Metadata = {
  title: { absolute: 'Fallback: a verified copy of your website that still opens when your site does not' },
  description: 'Fallback publishes the approved version of your static website to a public blockchain, checks it independently, and gives you a recovery link to share in advance.',
};

const eyebrow = 'text-sm font-semibold uppercase tracking-wider text-primary';
const h2 = 'mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-4xl sm:leading-[1.15]';
const lead = 'mt-4 max-w-2xl text-lg leading-relaxed text-muted';

function Section({ id, children, tone = 'canvas' }: { id: string; label?: string; children: React.ReactNode; tone?: 'canvas' | 'surface' }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className={`scroll-mt-20 ${tone === 'surface' ? 'bg-surface' : 'bg-canvas'}`}>
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">{children}</div>
    </section>
  );
}

function Heading({ id, kicker, title, children }: { id: string; kicker: string; title: string; children?: React.ReactNode }) {
  return (
    <div>
      <p className={eyebrow}>{kicker}</p>
      <h2 id={`${id}-h`} className={h2}>
        {title}
      </h2>
      {children ? <p className={lead}>{children}</p> : null}
    </div>
  );
}

export default function HomePage() {
  const cfg = publicConfig();
  return (
    <>
      {/* ------------------------------------------------------------------ HERO */}
      <section aria-labelledby="hero-h" className="on-night bg-night text-on-night">
        <div className="mx-auto grid grid-cols-1 max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
          <div>
            <p className="inline-flex items-center rounded-full border border-line-night px-3 py-1 text-sm font-medium text-accent-night">Release continuity for static websites</p>
            <h1 id="hero-h" className="mt-6 text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.25rem]">
              A verified copy of your website that still opens when your site doesn’t.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-on-night-muted sm:text-xl sm:leading-relaxed">
              Fallback publishes the version of your site you approved to a public blockchain, checks it independently, and gives you a recovery link to share in advance. If your site goes down or
              serves the wrong files, your users have somewhere to go.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Button asChild size="lg" variant="night">
                <Link href="#get-started">
                  Get started <ArrowRight aria-hidden className="size-5" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="night-outline">
                <Link href="#how-it-works">See how recovery works</Link>
              </Button>
            </div>
            <ul className="mt-10 space-y-3 text-base text-on-night-muted">
              {['Visitors need no wallet and no account', 'Checked against the blockchain in the visitor’s own browser', 'For static websites only'].map((t) => (
                <li key={t} className="flex items-start gap-2">
                  <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-accent-night" />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>
          <FailureDiagram />
        </div>
      </section>

      {/* --------------------------------------------------------------- PROBLEM */}
      <Section id="problem" label="The problem Fallback addresses">
        <Heading id="problem" kicker="The problem" title="When a website fails, its backups often fail with it.">
          Most teams can restore a site from a backup on a calm day. The difficult day is when your users can’t reach you, or can’t tell whether the files they are getting are the ones you released.
        </Heading>
        <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
          {[
            {
              t: 'Same account, same failure',
              d: 'Backups and earlier releases usually live with the same hosting provider, cloud account or deploy pipeline as the site. A suspended account, an expired domain or a compromised pipeline can take all of them at once.',
            },
            {
              t: 'No independent route for users',
              d: 'People reach you through one address. If it is unavailable, or serving files you did not release, there is nothing else to point them to, and no way for them to tell what you actually shipped.',
            },
            {
              t: 'Incident time is slow time',
              d: 'During an incident teams hunt for the right build, argue about whether it is acceptable, and publish a status page, while users wait. A fallback prepared in advance removes most of that.',
            },
          ].map((c) => (
            <div key={c.t} className="rounded-2xl border border-line bg-surface p-7">
              <h3 className="text-xl font-semibold text-ink">{c.t}</h3>
              <p className="mt-3 text-[1.0625rem] leading-relaxed text-muted">{c.d}</p>
            </div>
          ))}
        </div>
        <p className="mt-10 max-w-3xl text-lg leading-relaxed text-ink">
          Fallback is the preparation step: keep an independently retrievable copy of the release you approved, so there is a second route that does not share the first one’s weak points.
        </p>
      </Section>

      {/* ----------------------------------------------------------- HOW IT WORKS */}
      <Section id="how-it-works" label="How Fallback works" tone="surface">
        <Heading id="how-it-works" kicker="How it works" title="Four steps, done once per release.">
          Publishing, checking and approving are three separate steps on purpose. A published file is not a verified file, and a verified file is not an approved release.
        </Heading>
        <ol className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Upload,
              t: 'Publish',
              d: 'Upload your static build. Fallback checks every file, then your wallet publishes it to your own container on the X Layer blockchain (through TapeOut). Fallback never holds your keys.',
            },
            {
              icon: ScanSearch,
              t: 'Verify independently',
              d: 'A separate process reads the files back from the blockchain through at least two independent node operators and recomputes every SHA-256 hash. It never reuses your upload.',
            },
            { icon: KeyRound, t: 'Approve', d: 'You review the result and sign an approval. It is tied to those exact files at that exact location and cannot be replayed for another release.' },
            { icon: Link2, t: 'Share the recovery link', d: 'You get a link to hand out before any incident. It keeps working without your website, the Fallback dashboard, a wallet or an account.' },
          ].map((s, i) => (
            <li key={s.t} className="relative rounded-2xl border border-line bg-canvas p-7">
              <span className="flex size-11 items-center justify-center rounded-xl bg-night text-accent-night">
                <s.icon aria-hidden className="size-5" />
              </span>
              <p className="mt-5 text-sm font-semibold text-muted">Step {i + 1}</p>
              <h3 className="mt-1 text-xl font-semibold text-ink">{s.t}</h3>
              <p className="mt-3 text-[1.0625rem] leading-relaxed text-muted">{s.d}</p>
            </li>
          ))}
        </ol>
        <p className="mt-8">
          <Link href="/how-it-works" className="inline-flex min-h-11 items-center gap-2 text-lg font-semibold">
            Read the full explanation <ArrowRight aria-hidden className="size-5" />
          </Link>
        </p>
      </Section>

      {/* --------------------------------------------------- WHAT A VISITOR SEES */}
      <Section id="visitor" label="What a visitor experiences">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[1fr_1fr] lg:gap-16">
          <div>
            <Heading id="visitor" kicker="What your users see" title="A plain answer, and a copy they can open.">
              The recovery link opens a page that says exactly what it checked and what it found. No sign-up, no wallet prompt, nothing to install.
            </Heading>
            <ol className="mt-8 space-y-5">
              {[
                ['They open your link.', 'It is a normal web address. It works in any current browser.'],
                ['Their browser checks the blockchain.', 'It reads your approved release and compares every file’s hash with the record you signed.'],
                [
                  'They get one of three clear results.',
                  '“Files match the recorded manifest”, “File mismatch”, or “Cannot independently confirm”. Nothing is shown as good unless it matched exactly.',
                ],
                ['They open the static copy.', 'It runs in a sandbox, with a notice about anything that needs your servers and won’t work.'],
              ].map(([t, d], i) => (
                <li key={t} className="flex gap-4">
                  <span aria-hidden className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-night text-sm font-semibold text-accent-night">
                    {i + 1}
                  </span>
                  <p className="text-[1.0625rem] leading-relaxed text-muted">
                    <strong className="font-semibold text-ink">{t}</strong> {d}
                  </p>
                </li>
              ))}
            </ol>
          </div>
          <figure className="mx-auto w-full max-w-sm">
            <div className="overflow-hidden rounded-[2rem] border-[10px] border-night bg-night shadow-pop">
              {/* a real screenshot of the recovery page; cropped, not edited */}
              <img
                src="/preview/recovery-result-mobile.png"
                width={390}
                height={1517}
                alt="The recovery page on a phone: the publisher name, the result 'Files match the recorded manifest', the approval line, an 'Open recovery version' button, and a plain-language list of what the result means."
                className="h-[34rem] w-full object-cover object-top"
                loading="lazy"
              />
            </div>
            <figcaption className="mt-3 text-center text-sm text-muted">The recovery page. Real screenshot from a local test environment.</figcaption>
          </figure>
        </div>
      </Section>

      {/* ----------------------------------------------------------- PRODUCT PREVIEW */}
      <Section id="product" label="The operator dashboard" tone="surface">
        <Heading id="product" kicker="For the team that publishes" title="One page shows where a release stands, and the evidence.">
          The operator dashboard walks a release through the steps, keeps publishing, verification and approval visibly separate, and records the evidence for each file.
        </Heading>
        <figure className="mt-12">
          <div className="overflow-hidden rounded-2xl border border-line bg-canvas shadow-pop">
            <div className="flex items-center gap-2 border-b border-line bg-raised px-4 py-3" aria-hidden>
              <span className="size-3 rounded-full bg-line" />
              <span className="size-3 rounded-full bg-line" />
              <span className="size-3 rounded-full bg-line" />
            </div>
            <img
              src="/preview/operator-release.png"
              width={1280}
              height={2707}
              alt="The operator dashboard showing a release with every step done, an independent verification result 'Files match the recorded manifest' with five files each marked as matching, and the recovery link to share."
              className="h-[34rem] w-full object-cover object-top sm:h-[44rem]"
              loading="lazy"
            />
          </div>
          <figcaption className="mt-3 text-sm text-muted">
            The operator dashboard. Real screenshot from a local test environment (it shows the test-environment banner on purpose); the first run on X Layer mainnet is still to come.
          </figcaption>
        </figure>
      </Section>

      {/* -------------------------------------------------------------- VERIFICATION */}
      <Section id="verification" label="What verification means">
        <Heading id="verification" kicker="Verification" title="What “verified” means here, exactly.">
          Fallback only says “match” when every file matches. It never reports success when it could not finish checking.
        </Heading>
        <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-[1.1fr_1fr]">
          <div className="rounded-2xl border border-line bg-surface p-7 sm:p-8">
            <h3 className="flex items-center gap-2 text-xl font-semibold text-ink">
              <FileSearch aria-hidden className="size-5 text-primary" /> How it is checked
            </h3>
            <ul className="mt-5 space-y-4 text-[1.0625rem] leading-relaxed text-muted">
              {[
                ['Two independent node operators must return exactly the same answer.', 'If they disagree, or one is unreachable, the result is “cannot independently confirm”, never a vote.'],
                ['Every read is pinned to one block.', 'So an update in the middle of the check cannot mix old and new files.'],
                ['Every file is re-hashed.', 'The SHA-256 and size of the bytes actually retrieved are compared with the approved manifest, and extra or missing files are reported.'],
                ['The manifest itself is on the blockchain.', 'A recovery link plus the chain is enough to verify. It does not need Fallback’s servers.'],
                ['The contracts must be the ones we reviewed.', 'If the storage contract changes to code Fallback has not pinned, reading stops.'],
              ].map(([t, d]) => (
                <li key={t} className="flex gap-3">
                  <FileCheck2 aria-hidden className="mt-1 size-5 shrink-0 text-primary" />
                  <span>
                    <strong className="font-semibold text-ink">{t}</strong> {d}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="grid gap-5 content-start">
            <div className="rounded-2xl border border-success-line bg-success-bg p-7">
              <h3 className="text-xl font-semibold text-success">A match shows</h3>
              <ul className="mt-4 space-y-3 text-[1.0625rem] leading-relaxed text-ink">
                <li className="flex gap-3">
                  <Check aria-hidden className="mt-1 size-5 shrink-0 text-success" />
                  The files read from the blockchain are byte-for-byte the release you approved.
                </li>
                <li className="flex gap-3">
                  <Check aria-hidden className="mt-1 size-5 shrink-0 text-success" />
                  Your configured wallet signed that approval for that exact location.
                </li>
              </ul>
            </div>
            <div className="rounded-2xl border border-danger-line bg-danger-bg p-7">
              <h3 className="text-xl font-semibold text-danger">A match does not show</h3>
              <ul className="mt-4 space-y-3 text-[1.0625rem] leading-relaxed text-ink">
                <li className="flex gap-3">
                  <X aria-hidden className="mt-1 size-5 shrink-0 text-danger" />
                  That the code is free of bugs, vulnerabilities or malicious logic.
                </li>
                <li className="flex gap-3">
                  <X aria-hidden className="mt-1 size-5 shrink-0 text-danger" />
                  That your team or wallet was not compromised when you approved.
                </li>
                <li className="flex gap-3">
                  <X aria-hidden className="mt-1 size-5 shrink-0 text-danger" />
                  That this is your newest release, or that any backend is working.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </Section>

      {/* ----------------------------------------------------------------- WHO */}
      <Section id="who" label="Who Fallback is for" tone="surface">
        <Heading id="who" kicker="Who it’s for" title="Anyone responsible for keeping a website reachable.">
          Fallback is for sites made of static files. If your site needs a live backend to be useful, read the limits below first.
        </Heading>
        <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2">
          {[
            { t: 'Website owners', d: 'You run a static site and want a plan for the day it can’t be reached, one you can explain to your users in a single link.' },
            { t: 'Developers and release engineers', d: 'You ship builds from CI and want each approved release pinned by hash in a place your hosting provider doesn’t control.' },
            { t: 'Agencies', d: 'You look after sites for clients and want to hand over a recovery link plus an evidence report showing what was approved and when.' },
            { t: 'Continuity and operations teams', d: 'You own incident response and want a fallback you can rehearse, including a drill that compares a test fixture with the recovery copy.' },
          ].map((c) => (
            <div key={c.t} className="rounded-2xl border border-line bg-canvas p-7">
              <h3 className="text-xl font-semibold text-ink">{c.t}</h3>
              <p className="mt-3 text-[1.0625rem] leading-relaxed text-muted">{c.d}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* ------------------------------------------------------------ USE CASES */}
      <Section id="use-cases" label="Use cases">
        <Heading id="use-cases" kicker="Use cases" title="Situations where a second route matters." />
        <dl className="mt-12 grid grid-cols-1 gap-x-10 gap-y-8 md:grid-cols-2">
          {[
            ['Your hosting account is suspended or locked.', 'The recovery link does not depend on that account. Users can still open the approved release.'],
            ['A bad deployment goes live.', 'Users can open the release you approved and see, file by file, whether the copy matches. Your team can compare it with what the live site serves.'],
            ['Domain or DNS trouble.', 'The recovery page lives on its own address, separate from your site’s. It only needs the link and access to the blockchain.'],
            ['Planned maintenance or a migration.', 'Share the link in advance so users have a working version while the main site is moving.'],
          ].map(([t, d]) => (
            <div key={t} className="border-t border-line pt-5">
              <dt className="text-xl font-semibold text-ink">{t}</dt>
              <dd className="mt-2 text-[1.0625rem] leading-relaxed text-muted">{d}</dd>
            </div>
          ))}
        </dl>
      </Section>

      {/* -------------------------------------------------------------- LIMITS */}
      <Section id="limits" label="What Fallback can't do" tone="surface">
        <Heading id="limits" kicker="Limits" title="What Fallback can’t do.">
          The honest list, before you rely on it.
        </Heading>
        <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2">
          {[
            [
              'Static files only.',
              'HTML, CSS, JavaScript, images and fonts. Fallback does not restore databases, APIs, logins, payments or any backend service. The recovery copy tells visitors what will not work.',
            ],
            ['Not an audit or a malware scanner.', 'It proves the files are the ones you approved, not that they are safe. Review what you approve.'],
            ['It may not be your latest release.', 'A recovery link points at the release you approved when you made it. Visitors are told it may be older.'],
            ['It relies on the blockchain’s nodes.', 'By default two independent operators. If they are unreachable, visitors see “cannot independently confirm”, not a guess.'],
            ['Publishing has costs and prerequisites.', 'You need a wallet, a TapeOut circuit on X Layer, and a small amount of OKB for fees, which the app reads from the chain before you sign.'],
            ['Self-hosted today.', 'You run the dashboard and the recovery page on your own domains. There is no hosted service.'],
          ].map(([t, d]) => (
            <div key={t} className="rounded-2xl border border-line bg-canvas p-7">
              <h3 className="text-lg font-semibold text-ink">{t}</h3>
              <p className="mt-2 text-[1.0625rem] leading-relaxed text-muted">{d}</p>
            </div>
          ))}
        </div>
        <div className="mt-8 rounded-2xl border border-warning-line bg-warning-bg p-7">
          <h3 className="text-lg font-semibold text-warning">Where this stands today</h3>
          <p className="mt-2 max-w-3xl text-[1.0625rem] leading-relaxed text-ink">
            Fallback is pre-release. It has been tested end to end on a local copy of X Layer. It has not yet been run on X Layer mainnet, has not been independently audited, and has no customers or
            case studies to point to.
          </p>
        </div>
      </Section>

      {/* ---------------------------------------------------------- GET STARTED */}
      <Section id="get-started" label="How to get started">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1fr_1fr]">
          <div>
            <Heading id="get-started" kicker="Get started" title="What you need, and what you do.">
              Setting up takes four steps. Nothing is published, and no funds are spent, until you confirm each transaction in your own wallet.
            </Heading>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/login">
                  Sign in to the operator dashboard <ArrowRight aria-hidden className="size-5" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="secondary">
                <Link href="/how-it-works#get-started">Read the setup guide</Link>
              </Button>
            </div>
          </div>
          <ol className="space-y-5">
            {[
              ['Have a static build.', 'A .zip or a folder such as dist/, with an index.html.'],
              ['Have a wallet and a circuit.', 'A wallet that can sign on X Layer, and a TapeOut circuit it owns. The app shows the live fees for anything still to set up.'],
              ['Run Fallback and sign in.', 'Run the dashboard and the recovery page on separate addresses, with your wallet’s address configured as the operator.'],
              ['Publish, verify, approve, share.', 'Follow the steps in the dashboard, then publish the recovery link somewhere permanent: your docs, your status page, a pinned announcement.'],
            ].map(([t, d], i) => (
              <li key={t} className="flex gap-4 rounded-2xl border border-line bg-surface p-6">
                <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-full bg-night font-semibold text-accent-night">
                  {i + 1}
                </span>
                <p className="text-[1.0625rem] leading-relaxed text-muted">
                  <strong className="font-semibold text-ink">{t}</strong> {d}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </Section>

      {/* ------------------------------------------------------------ FINAL CTA */}
      <section aria-labelledby="final-h" className="on-night bg-night text-on-night">
        <div className="mx-auto max-w-6xl px-4 py-20 text-center sm:px-6 sm:py-24">
          <h2 id="final-h" className="mx-auto max-w-3xl text-3xl font-semibold tracking-tight sm:text-5xl sm:leading-[1.1]">
            Decide where your users go before you need to.
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-lg text-on-night-muted">Prepare the recovery link now. Hope you never have to use it.</p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg" variant="night">
              <Link href="/login">Operator sign-in</Link>
            </Button>
            <Button asChild size="lg" variant="night-outline">
              <a href={cfg.recoveryOrigin}>I have a recovery link</a>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
