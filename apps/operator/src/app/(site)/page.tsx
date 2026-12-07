import Link from 'next/link';
import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import { ArrowRight, ArrowUpRight, Check, X } from 'lucide-react';
import { EcosystemFlow } from '@/components/site/EcosystemFlow';
import { HeroConsole } from '@/components/site/HeroConsole';
import { Marquee } from '@/components/site/Marquee';
import { OutcomeTabs } from '@/components/site/OutcomeTabs';
import { StepsScroller } from '@/components/site/StepsScroller';
import { publicConfig } from '@/lib/server-session';

export const metadata: Metadata = pageMeta({
  title: 'Fallback: a second way in for your website, verified on X Layer',
  absoluteTitle: true,
  description:
    'Fallback puts the release of your static website you approved on X Layer through TapeOut DeWEB, reads it back independently, and gives you a recovery link to share before anything breaks.',
  path: '/',
});

/* ---------------------------------------------------------------- shared bits */
const wrap = 'mx-auto w-full max-w-7xl px-5 sm:px-8';
const kicker = 'font-mono text-[0.875rem] uppercase tracking-[0.2em] text-accent-night';
const h2 = 'mt-5 font-display text-[2.5rem] font-semibold leading-[1.02] tracking-[-0.035em] text-on-night sm:text-6xl lg:text-[4.25rem]';
const lead = 'mt-6 max-w-2xl text-lg leading-relaxed text-on-night-muted sm:text-xl sm:leading-relaxed';
const btn =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-base font-semibold no-underline transition-[transform,background-color,color] duration-200 hover:-translate-y-0.5';
const btnPrimary = `${btn} bg-accent-night text-void hover:bg-accent-night-hover`;
const btnGhost = `${btn} border border-hair-strong text-on-night hover:bg-void-3`;

function SectionHead({ id, n, label, title, children }: { id: string; n: string; label: string; title: string; children?: React.ReactNode }) {
  return (
    <header className="max-w-4xl">
      <p className={kicker} data-reveal>
        <span className="text-dim">{n} /</span> {label}
      </p>
      <h2 id={`${id}-h`} className={h2} data-split>
        {title}
      </h2>
      {children ? (
        <p className={lead} data-reveal>
          {children}
        </p>
      ) : null}
    </header>
  );
}

const PROBLEMS = [
  [
    'Same account, same failure',
    'Backups and older builds sit with the same host, cloud account or pipeline as the site. A suspended account, an expired domain or a compromised pipeline takes all of them at once.',
  ],
  [
    'No second route',
    'Users reach you through one address. When it is down, or serving files you did not ship, there is nowhere else to send them and no way for them to tell what you actually released.',
  ],
  ['Incident time is slow time', 'Teams hunt for the right build and argue whether it is safe to point people at, while users wait. A route prepared in advance removes most of that.'],
] as const;

const CHECKED = [
  [
    'Two operators, one answer',
    'At least two independent node operators must return exactly the same bytes. If they disagree or one is unreachable, the result is “cannot independently confirm”, never a vote.',
  ],
  ['Pinned to one block', 'Every read happens at the same block, so an update in the middle of a check cannot mix old and new files.'],
  ['Every file re-hashed', 'The SHA-256 and size of the bytes actually retrieved are compared with the approved manifest. Extra and missing files are reported.'],
  ['Manifest on chain', 'A recovery link plus the chain is enough to verify. It does not need Fallback’s servers.'],
  ['Contracts pinned', 'If the TapeOut storage contract is upgraded to code Fallback has not reviewed, reading stops instead of trusting it.'],
] as const;

const AUDIENCES = [
  [
    'Web3 teams in an incident',
    'Protocols, DAOs and wallets: keep incident pages, docs and emergency instructions reachable and checkable when the hosted site is down or disputed. Static content only: visitors cannot transact from the copy.',
  ],
  ['Developers and release engineers', 'Pin every approved build by hash, somewhere your hosting provider does not control.'],
  ['Agencies', 'Hand each client a recovery link and an evidence report of what was approved, and when.'],
  ['Docs, status and marketing sites', 'Any static site that has to stay reachable, Web2 included. No visitor ever needs a wallet.'],
] as const;

const SCENARIOS = [
  ['Hosting account suspended or locked', 'The recovery link does not depend on that account.'],
  ['A bad or tampered deploy goes live', 'Users can open the release you approved and see, file by file, that it matches.'],
  ['Domain or DNS trouble', 'The recovery page lives at its own address, separate from your site.'],
  ['Planned migration', 'Share the link in advance so users have a working version while you move.'],
] as const;

const LIMITS = [
  ['Static files only', 'HTML, CSS, JavaScript, images and fonts. No databases, APIs, logins, payments or backends. The recovery copy tells visitors what will not work.'],
  ['Not an audit or a malware scanner', 'It proves the files are the ones you approved, not that they are harmless. Review what you approve.'],
  ['Maybe not your latest release', 'A recovery link points at the release that was current when you shared it. Visitors are told it may be older.'],
  ['Relies on the chain’s node operators', 'Two by default. If they are unreachable, visitors see “cannot independently confirm”, not a guess.'],
  ['Publishing has costs and prerequisites', 'A wallet, a TapeOut circuit on X Layer, and some OKB for fees, which the app reads live from the chain before you sign.'],
  ['Self-hosted today', 'You run the dashboard and the recovery page on your own domains. There is no hosted service yet.'],
] as const;

export default function HomePage() {
  const cfg = publicConfig();
  return (
    <div className="on-night overflow-x-clip bg-void text-on-night">
      {/* ========================================================================================= HERO */}
      <section aria-labelledby="hero-h" className="relative isolate">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--color-hair)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-hair)_1px,transparent_1px)] bg-[size:72px_72px] [mask-image:radial-gradient(ellipse_70%_60%_at_60%_30%,#000_30%,transparent_75%)]" />
          <div className="absolute -top-40 right-[-10%] size-[44rem] rounded-full bg-accent-night/10 blur-[140px]" data-parallax="0.3" />
        </div>
        <div className={`${wrap} pb-14 pt-10 sm:pt-12 lg:pb-20`}>
          <p
            className="inline-flex items-center gap-2 rounded-full border border-hair-strong bg-void-2/80 px-3.5 py-1.5 font-mono text-[0.875rem] uppercase tracking-[0.16em] text-on-night-muted"
            data-reveal
          >
            <span className="size-1.5 rounded-full bg-accent-night" /> Release continuity on X Layer
          </p>
          <h1
            id="hero-h"
            className="mt-7 max-w-[15ch] font-display text-[3rem] font-semibold leading-[0.94] tracking-[-0.045em] sm:max-w-none sm:text-7xl lg:text-[5.4rem] xl:text-[5.75rem]"
            data-split="now"
          >
            A second way in <br className="hidden sm:block" />
            to your website, <br className="hidden sm:block" />
            <span className="text-accent-night">verified on X&nbsp;Layer.</span>
          </h1>
          <div className="mt-10 grid grid-cols-1 items-start gap-14 lg:mt-12 lg:grid-cols-[0.85fr_1fr] lg:gap-16">
            <div>
              <p className="max-w-xl text-lg leading-relaxed text-on-night-muted sm:text-[1.2rem] sm:leading-relaxed" data-reveal>
                Fallback puts the release you approved on X Layer through TapeOut DeWEB, reads it back independently, and gives you a recovery link to share in advance. When your site is down or
                serving the wrong files, your users open the link and their own browser checks every file before showing anything.
              </p>
              <div className="mt-10 flex flex-wrap gap-3" data-reveal>
                <Link href="#get-started" className={btnPrimary}>
                  Get started <ArrowRight aria-hidden className="size-5" />
                </Link>
                <Link href="#how-it-works" className={btnGhost}>
                  See how recovery works
                </Link>
              </div>
              <ul className="mt-10 space-y-2.5 font-mono text-[0.875rem] text-on-night-muted" data-reveal>
                {['No wallet or account for visitors', 'Checked by 2+ independent node operators', 'For static websites'].map((t) => (
                  <li key={t} className="flex items-center gap-2.5">
                    <Check aria-hidden className="size-3.5 text-accent-night" strokeWidth={3} />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <div data-reveal>
              <HeroConsole />
            </div>
          </div>
        </div>
      </section>

      <Marquee />

      {/* ====================================================================================== PROBLEM */}
      <section id="problem" aria-labelledby="problem-h" className="scroll-mt-12 py-10 sm:py-12 lg:py-14">
        <div className={wrap}>
          <p className={kicker} data-reveal>
            <span className="text-dim">01 /</span> The problem
          </p>
          <h2 id="problem-h" className="sr-only">
            When a website fails, its backups often fail with it.
          </h2>
          <p aria-hidden className="mt-8 max-w-5xl font-display text-[2rem] font-semibold leading-[1.12] tracking-[-0.03em] sm:text-5xl sm:leading-[1.08]" data-scrub-words>
            When a website fails, its backups often fail with it. The hard day is not restoring from backup. It is when the host, the domain or the pipeline is the thing that broke.
          </p>
          <ol className="mt-12 lg:mt-14 grid grid-cols-1 gap-x-10 gap-y-12 md:grid-cols-3">
            {PROBLEMS.map(([t, d], i) => (
              <li key={t} className="border-t border-hair-strong pt-6" data-reveal>
                <p className="font-mono text-sm text-dim">0{i + 1}</p>
                <h3 className="mt-3 font-display text-2xl font-semibold tracking-tight">{t}</h3>
                <p className="mt-3 text-[1.0625rem] leading-relaxed text-on-night-muted">{d}</p>
              </li>
            ))}
          </ol>
          <p className="mt-10 lg:mt-12 max-w-3xl text-xl leading-relaxed text-on-night" data-reveal>
            Fallback is the second route, prepared before you need it: an independently retrievable copy of the release you approved, that does not share the first route’s weak points.
          </p>
        </div>
      </section>

      {/* ================================================================================= HOW IT WORKS */}
      <section id="how-it-works" aria-labelledby="how-it-works-h" className="scroll-mt-12 border-t border-hair bg-void-2/60 py-10 sm:py-12 lg:py-14">
        <div className={wrap}>
          <SectionHead id="how-it-works" n="02" label="How it works" title="Four steps. Once per release.">
            Publishing, checking and approving are separate on purpose. A published file is not a verified file, and a verified file is not an approved release.
          </SectionHead>
          <div className="mt-12 lg:mt-14">
            <StepsScroller />
          </div>
          <figure className="mt-14 lg:mt-16">
            <div className="overflow-hidden rounded-2xl border border-hair-strong bg-void-3 shadow-[0_50px_140px_-50px_rgba(127,214,206,0.35)]">
              <div aria-hidden className="flex items-center gap-1.5 border-b border-hair px-4 py-3">
                <span className="size-2.5 rounded-full bg-hair-strong" />
                <span className="size-2.5 rounded-full bg-hair-strong" />
                <span className="size-2.5 rounded-full bg-hair-strong" />
              </div>
              <img
                src="/preview/operator-release.png"
                width={1280}
                height={2709}
                decoding="async"
                alt="The operator dashboard: a release with every step done, an independent verification result “Files match the recorded manifest” with each file marked as matching, and the recovery link to share."
                className="h-[26rem] w-[230%] max-w-none object-cover object-left-top sm:h-[38rem] sm:w-full sm:max-w-full sm:object-top"
              />
            </div>
            <figcaption className="mt-4 font-mono text-[0.875rem] leading-relaxed text-dim">
              The operator dashboard today. A real screenshot from the local test environment, so it shows the test-chain banner on purpose.
            </figcaption>
          </figure>
          <p className="mt-10 lg:mt-12" data-reveal>
            <Link href="/how-it-works" className="inline-flex min-h-11 items-center gap-2 text-lg font-semibold text-accent-night no-underline hover:underline">
              Read the full explanation <ArrowRight aria-hidden className="size-5" />
            </Link>
          </p>
        </div>
      </section>

      {/* ================================================================================ VISITOR VIEW */}
      <section id="visitor" aria-labelledby="visitor-h" className="scroll-mt-12 py-10 sm:py-12 lg:py-14">
        <div className={wrap}>
          <SectionHead id="visitor" n="03" label="What your users see" title="A plain answer, and a copy they can open.">
            No sign-up, no wallet prompt, nothing to install. The page says exactly what it checked and what it found, in one of three outcomes.
          </SectionHead>
          <div className="mt-10 lg:mt-12" data-reveal>
            <OutcomeTabs />
          </div>
        </div>
      </section>

      {/* ================================================================================ VERIFICATION */}
      <section id="verification" aria-labelledby="verification-h" className="scroll-mt-12 border-t border-hair py-10 sm:py-12 lg:py-14">
        <div className={wrap}>
          <SectionHead id="verification" n="04" label="Verification" title="What “verified” means. Exactly.">
            Fallback only says “match” when every file matches. It never reports success when it could not finish checking.
          </SectionHead>
          <dl className="mt-10 lg:mt-12 divide-y divide-hair border-y border-hair">
            {CHECKED.map(([t, d]) => (
              <div key={t} className="grid grid-cols-1 gap-2 py-6 md:grid-cols-[18rem_1fr] md:gap-10" data-reveal>
                <dt className="font-display text-xl font-semibold tracking-tight">{t}</dt>
                <dd className="max-w-3xl text-[1.0625rem] leading-relaxed text-on-night-muted">{d}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-10 lg:mt-12 grid grid-cols-1 gap-14 md:grid-cols-2 md:gap-0 md:divide-x md:divide-hair">
            <div className="md:pr-12" data-reveal>
              <h3 className="font-display text-3xl font-semibold tracking-tight text-success-night">A match shows</h3>
              <ul className="mt-6 space-y-4 text-lg leading-relaxed">
                {['The files read from the chain are byte-for-byte the release you approved.', 'The wallet that signed the approval, for that exact release and location.'].map((t) => (
                  <li key={t} className="flex gap-3">
                    <Check aria-hidden className="mt-1.5 size-5 shrink-0 text-success-night" strokeWidth={2.5} />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <div className="md:pl-12" data-reveal>
              <h3 className="font-display text-3xl font-semibold tracking-tight text-danger-night">A match does not show</h3>
              <ul className="mt-6 space-y-4 text-lg leading-relaxed">
                {[
                  'That the code is free of bugs, vulnerabilities or malicious logic.',
                  'That your team or wallet was not compromised when you approved.',
                  'That this is your newest release, or that any backend is working.',
                ].map((t) => (
                  <li key={t} className="flex gap-3">
                    <X aria-hidden className="mt-1.5 size-5 shrink-0 text-danger-night" strokeWidth={2.5} />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================================== ECOSYSTEM */}
      <section id="ecosystem" aria-labelledby="ecosystem-h" className="scroll-mt-12 border-t border-hair bg-void-2/60 py-10 sm:py-12 lg:py-14">
        <div className={wrap}>
          <SectionHead id="ecosystem" n="05" label="Built on TapeOut" title="Every byte lives on X Layer, through TapeOut.">
            Fallback is a TapeOut DeWEB application. Your release is published into a TapeOut container you own and read back with the TapeKit kernel, so the recovery portal can verify it without your
            original site or the Fallback dashboard.
          </SectionHead>
          <div className="mt-12 lg:mt-14">
            <EcosystemFlow />
          </div>
          <dl className="mt-12 lg:mt-14 grid grid-cols-1 gap-x-12 gap-y-10 md:grid-cols-2">
            {[
              ['TapeOut DeWEB SiteRegistry', 'Each file, its chunks and the release manifest are written to your container. Registry 0xd6ef…adb6 on X Layer (chain 196).'],
              [
                'TapeOut circuits and containers',
                'You publish into a circuit your wallet owns, such as 27.2.2.tape. Opening the container and activating its name (DomainBinding) are part of setup; fees are read live and shown before you sign.',
              ],
              ['TapeKit kernel', 'Vendored unmodified and hash-pinned at commit 37c617e. Fallback uses it to read releases back through independent node operators.'],
              ['X Layer', 'Reads are pinned to a block and the registry implementation is pinned (ERC-1967), so an unreviewed upgrade stops verification instead of passing it.'],
            ].map(([t, d]) => (
              <div key={t} className="border-t border-hair-strong pt-6" data-reveal>
                <dt className="font-display text-xl font-semibold tracking-tight">{t}</dt>
                <dd className="mt-2 text-[1.0625rem] leading-relaxed text-on-night-muted">{d}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ============================================================================ WHO + USE CASES */}
      <section id="who" aria-labelledby="who-h" className="scroll-mt-12 py-10 sm:py-12 lg:py-14">
        <div className={wrap}>
          <SectionHead id="who" n="06" label="Who it’s for" title="For teams whose users can’t be left at a dead link." />
          <div className="mt-10 lg:mt-12 grid grid-cols-1 gap-16 lg:grid-cols-2 lg:gap-20">
            <ul className="divide-y divide-hair border-y border-hair">
              {AUDIENCES.map(([t, d]) => (
                <li key={t} className="py-6" data-reveal>
                  <h3 className="font-display text-2xl font-semibold tracking-tight">{t}</h3>
                  <p className="mt-2 text-[1.0625rem] leading-relaxed text-on-night-muted">{d}</p>
                </li>
              ))}
            </ul>
            <div id="use-cases" aria-labelledby="use-cases-h" className="scroll-mt-14 lg:mt-16" role="region">
              <h3 id="use-cases-h" className="font-mono text-[0.875rem] uppercase tracking-[0.2em] text-accent-night" data-reveal>
                Use cases
              </h3>
              <ol className="mt-6 space-y-3">
                {SCENARIOS.map(([t, d], i) => (
                  <li key={t} className="group rounded-2xl border border-hair bg-void-2 p-6 transition-colors hover:border-hair-strong" data-reveal>
                    <p className="flex items-baseline gap-3">
                      <span className="font-mono text-sm text-dim">0{i + 1}</span>
                      <span className="font-display text-xl font-semibold tracking-tight">{t}</span>
                    </p>
                    <p className="mt-2 pl-9 text-[1.0625rem] leading-relaxed text-on-night-muted">{d}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================================== PRICING */}
      <section id="pricing" aria-labelledby="pricing-h" className="scroll-mt-12 border-t border-hair bg-void-2/60 py-10 sm:py-12 lg:py-14">
        <div className={wrap}>
          <SectionHead id="pricing" n="07" label="Business model" title="Open source. Paid when we run it for you.">
            The chain’s security properties are not something we can charge for. The work around them is: publishing and checking every release, rehearsing failover, and noticing when the live site
            stops matching.
          </SectionHead>
          <div className="mt-10 lg:mt-12 grid grid-cols-1 gap-px overflow-hidden rounded-3xl border border-hair bg-hair lg:grid-cols-3">
            {[
              {
                name: 'Open source',
                tag: 'Available now',
                price: 'Free, MIT licensed',
                note: 'You pay X Layer network fees only, read live from the chain before you sign.',
                items: ['Self-host the dashboard and recovery page', 'Publish, verify, approve, share', 'Release history and evidence export', 'Controlled recovery drill'],
              },
              {
                name: 'Team',
                tag: 'Planned',
                price: 'Per protected site, monthly',
                note: 'For teams that ship often and want it automatic.',
                items: ['Publish and verify from CI on every release', 'Scheduled recovery drills', 'Alerts when the live site stops matching', 'Hosted recovery page on your domain'],
              },
              {
                name: 'Agency & enterprise',
                tag: 'Planned',
                price: 'Annual',
                note: 'For many sites, many clients, or many approvers.',
                items: ['Several approvers per release', 'Client hand-over reports', 'Compliance-friendly evidence export', 'Support'],
              },
            ].map((p) => (
              <div key={p.name} className="flex flex-col bg-void p-8 sm:p-10" data-reveal>
                <p className={`font-mono text-[0.875rem] uppercase tracking-[0.18em] ${p.tag === 'Available now' ? 'text-accent-night' : 'text-warn-night'}`}>{p.tag}</p>
                <h3 className="mt-4 font-display text-3xl font-semibold tracking-tight">{p.name}</h3>
                <p className="mt-2 text-lg text-on-night">{p.price}</p>
                <p className="mt-2 text-[0.95rem] text-on-night-muted">{p.note}</p>
                <ul className="mt-8 space-y-3 text-[1rem] text-on-night-muted">
                  {p.items.map((t) => (
                    <li key={t} className="flex gap-3">
                      <Check aria-hidden className="mt-1 size-4 shrink-0 text-accent-night" strokeWidth={3} />
                      {t}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p className="mt-8 max-w-3xl text-[1rem] leading-relaxed text-on-night-muted" data-reveal>
            Prices for the planned tiers will be set after pilot interviews; none are invented here. Teams keep paying because the work recurs: every release has to be published, verified and approved
            again, and a failover plan is only worth something if it is rehearsed.
          </p>
          <p className="mt-6" data-reveal>
            <Link href="/pricing" className="inline-flex min-h-11 items-center gap-2 text-lg font-semibold text-accent-night no-underline hover:underline">
              Read the full pricing page, target markets and business model <ArrowRight aria-hidden className="size-5" />
            </Link>
          </p>
        </div>
      </section>

      {/* ====================================================================================== LIMITS */}
      <section id="limits" aria-labelledby="limits-h" className="scroll-mt-12 py-10 sm:py-12 lg:py-14">
        <div className={wrap}>
          <SectionHead id="limits" n="08" label="Limits" title="What Fallback can’t do.">
            The honest list, before you rely on it.
          </SectionHead>
          <ul className="mt-10 lg:mt-12 grid grid-cols-1 gap-x-16 md:grid-cols-2">
            {LIMITS.map(([t, d]) => (
              <li key={t} className="flex gap-4 border-t border-hair py-6" data-reveal>
                <X aria-hidden className="mt-1 size-5 shrink-0 text-dim" />
                <div>
                  <h3 className="font-display text-xl font-semibold tracking-tight">{t}</h3>
                  <p className="mt-2 text-[1.0625rem] leading-relaxed text-on-night-muted">{d}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-12 flex flex-col gap-3 rounded-2xl border border-warn-night/40 bg-warn-night/[0.06] p-6 sm:flex-row sm:items-start sm:gap-6 sm:p-8" data-reveal>
            <p className="shrink-0 font-mono text-[0.875rem] uppercase tracking-[0.18em] text-warn-night">Where this stands today</p>
            <p className="text-[1.0625rem] leading-relaxed text-on-night">
              Fallback is pre-release. The deployed recovery portal reads X Layer mainnet live. Publishing has been tested end to end on a local copy of X Layer with the real TapeOut contracts; the
              first release published to mainnet is still pending. It has not been independently audited, and has no customers or case studies to point to.
            </p>
          </div>
        </div>
      </section>

      {/* ================================================================================= GET STARTED */}
      <section id="get-started" aria-labelledby="get-started-h" className="scroll-mt-12 border-t border-hair bg-void-2/60 py-10 sm:py-12 lg:py-14">
        <div className={wrap}>
          <SectionHead id="get-started" n="09" label="Get started" title="What you need, and what you do.">
            Nothing is published and no funds are spent until you confirm each transaction in your own wallet.
          </SectionHead>
          <ol className="mt-10 lg:mt-12 grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4 lg:gap-8">
            {[
              ['Have a static build', 'A .zip or a folder such as dist/, with an index.html.'],
              ['Have a wallet and a circuit', 'A wallet that signs on X Layer and a TapeOut circuit it owns. The app shows live fees for anything still to set up.'],
              ['Run Fallback and sign in', 'Run the dashboard and the recovery page on separate addresses, with your wallet configured as the operator.'],
              ['Publish, verify, approve, share', 'Follow the steps in the dashboard, then put the recovery link somewhere permanent.'],
            ].map(([t, d], i) => (
              <li key={t} className="relative" data-reveal>
                <span className="flex size-12 items-center justify-center rounded-full border border-hair-strong bg-void font-mono text-accent-night">{i + 1}</span>
                <h3 className="mt-6 font-display text-2xl font-semibold tracking-tight">{t}</h3>
                <p className="mt-2 text-[1.0625rem] leading-relaxed text-on-night-muted">{d}</p>
              </li>
            ))}
          </ol>
          <div className="mt-14 flex flex-wrap gap-3" data-reveal>
            <Link href="/login" className={btnPrimary}>
              Sign in to the operator dashboard <ArrowRight aria-hidden className="size-5" />
            </Link>
            <Link href="/how-it-works#get-started" className={btnGhost}>
              Read the setup guide
            </Link>
          </div>
        </div>
      </section>

      {/* =================================================================================== FINAL CTA */}
      <section aria-labelledby="final-h" className="relative isolate overflow-hidden py-16 sm:py-20">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute left-1/2 top-1/2 size-[52rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent-night/10 blur-[160px]" />
          <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--color-hair)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-hair)_1px,transparent_1px)] bg-[size:72px_72px] [mask-image:radial-gradient(ellipse_50%_50%_at_50%_50%,#000_20%,transparent_70%)]" />
        </div>
        <div className={`${wrap} text-center`}>
          <h2 id="final-h" className="mx-auto max-w-5xl font-display text-5xl font-semibold leading-[0.98] tracking-[-0.045em] sm:text-7xl lg:text-8xl" data-split>
            Decide where your users go before you need to.
          </h2>
          <p className="mx-auto mt-8 max-w-xl text-xl text-on-night-muted" data-reveal>
            Prepare the recovery link now. Hope you never have to use it.
          </p>
          <div className="mt-12 flex flex-wrap justify-center gap-3" data-reveal>
            <Link href="/login" className={btnPrimary}>
              Operator sign-in <ArrowRight aria-hidden className="size-5" />
            </Link>
            <a href={cfg.recoveryOrigin} className={btnGhost}>
              I have a recovery link <ArrowUpRight aria-hidden className="size-5" />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
