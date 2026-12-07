import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Check } from 'lucide-react';
import { Button } from '@fallback/ui';
import { pageMeta } from '@/lib/seo';
import { publicConfig } from '@/lib/server-session';

export const metadata: Metadata = pageMeta({
  title: 'Pricing',
  description:
    'Fallback is open source (MIT) and free to self-host; you pay only X Layer network fees, read live from the chain. Planned paid tiers cover the recurring work: publishing and verifying every release, rehearsing failover, and monitoring the live site.',
  path: '/pricing',
});

const wrap = 'mx-auto w-full max-w-7xl px-5 sm:px-8';
const kicker = 'font-mono text-[0.875rem] uppercase tracking-[0.2em] text-accent-night';

function Head({ id, n, label, title, children }: { id: string; n: string; label: string; title: string; children?: React.ReactNode }) {
  return (
    <header className="max-w-4xl">
      <p className={kicker} data-reveal>
        <span className="text-dim">{n} /</span> {label}
      </p>
      <h2 id={`${id}-h`} className="mt-5 font-display text-[2.5rem] font-semibold leading-[1.02] tracking-[-0.035em] text-on-night sm:text-5xl lg:text-6xl" data-split>
        {title}
      </h2>
      {children ? (
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-on-night-muted sm:text-xl sm:leading-relaxed" data-reveal>
          {children}
        </p>
      ) : null}
    </header>
  );
}

const TIERS = [
  {
    name: 'Open source',
    tag: 'Available now',
    tagTone: 'text-accent-night',
    price: 'Free, MIT licensed',
    note: 'You pay X Layer network fees only, read live from the chain before you sign.',
    items: ['Self-host the dashboard and recovery page', 'Publish, verify, approve, share', 'Release history and evidence export', 'Controlled recovery drill'],
  },
  {
    name: 'Team',
    tag: 'Planned',
    tagTone: 'text-warn-night',
    price: 'Per protected site, monthly',
    note: 'For teams that ship often and want it automatic.',
    items: ['Publish and verify from CI on every release', 'Scheduled recovery drills', 'Alerts when the live site stops matching', 'Hosted recovery page on your domain'],
  },
  {
    name: 'Agency & enterprise',
    tag: 'Planned',
    tagTone: 'text-warn-night',
    price: 'Annual',
    note: 'For many sites, many clients, or many approvers.',
    items: ['Several approvers per release', 'Client hand-over reports', 'Compliance-friendly evidence export', 'Support'],
  },
] as const;

const MARKETS = [
  [
    'Web3 teams — protocols, DAOs, wallets',
    'Incident pages, docs and emergency instructions that stay reachable and checkable when the hosted site is down or disputed.',
    'An outage is the highest-stakes moment for them. The copy must not depend on the same host that failed, and a visitor has to be able to confirm it is real.',
  ],
  [
    'Developers and release engineers',
    'Every approved build pinned by hash somewhere the hosting provider does not control.',
    'They ship often, so the publish-verify-approve cycle repeats on every release — the natural place to automate and charge per release.',
  ],
  [
    'Agencies',
    'A recovery link and an evidence report per client site, with who approved what and when.',
    'They run many sites for many clients, so multi-approver workflows and hand-over reports are worth paying for.',
  ],
  [
    'Docs, status and marketing sites (Web2 included)',
    'Any static page that has to stay reachable, with no visitor wallet or account.',
    'They need uptime continuity without a Web3 learning curve; a hosted recovery page and drift alerts make it turnkey.',
  ],
] as const;

export default function PricingPage() {
  const cfg = publicConfig();
  return (
    <div className="on-night bg-void text-on-night">
      {/* hero */}
      <div className="relative isolate border-b border-hair">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,var(--color-hair)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-hair)_1px,transparent_1px)] bg-[size:72px_72px] [mask-image:radial-gradient(ellipse_60%_80%_at_20%_0%,#000_20%,transparent_70%)]"
        />
        <div className={`${wrap} py-14 sm:py-20`}>
          <p className={kicker} data-reveal>
            Pricing
          </p>
          <h1 className="mt-5 max-w-4xl font-display text-5xl font-semibold leading-[1] tracking-[-0.04em] sm:text-7xl" data-split="now">
            Free to self-host. Paid when we run it for you.
          </h1>
          <p className="mt-7 max-w-2xl text-lg leading-relaxed text-on-night-muted sm:text-xl sm:leading-relaxed" data-reveal>
            Fallback is open source (MIT) and free to run yourself — you pay only X Layer network fees, which the app reads live from the chain. The paid tiers are for the recurring work a team does
            not want to run themselves: publishing and verifying every release, rehearsing failover, and noticing when the live site stops matching.
          </p>
        </div>
      </div>

      {/* tiers */}
      <section aria-labelledby="tiers-h" className="py-10 sm:py-12 lg:py-14">
        <div className={wrap}>
          <Head id="tiers" n="01" label="Plans" title="Three ways to run it." />
          <div className="mt-10 lg:mt-12 grid grid-cols-1 gap-px overflow-hidden rounded-3xl border border-hair bg-hair lg:grid-cols-3">
            {TIERS.map((p) => (
              <div key={p.name} className="flex flex-col bg-void p-8 sm:p-10" data-reveal>
                <p className={`font-mono text-[0.875rem] uppercase tracking-[0.18em] ${p.tagTone}`}>{p.tag}</p>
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
        </div>
      </section>

      {/* target markets */}
      <section aria-labelledby="markets-h" className="border-t border-hair bg-void-2/60 py-10 sm:py-12 lg:py-14">
        <div className={wrap}>
          <Head id="markets" n="02" label="Who it is for" title="Who pays, and why.">
            The people who feel the problem most, the page they keep reachable, and the reason paying is worth it.
          </Head>
          <dl className="mt-10 lg:mt-12 divide-y divide-hair border-y border-hair">
            {MARKETS.map(([who, keep, why]) => (
              <div key={who} className="grid grid-cols-1 gap-3 py-7 md:grid-cols-[16rem_1fr_1fr] md:gap-10" data-reveal>
                <dt className="font-display text-xl font-semibold tracking-tight text-on-night">{who}</dt>
                <dd className="text-[1.0625rem] leading-relaxed text-on-night-muted">{keep}</dd>
                <dd className="text-[1.0625rem] leading-relaxed text-on-night-muted">{why}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* why they keep paying */}
      <section aria-labelledby="recur-h" className="py-10 sm:py-12 lg:py-14">
        <div className={wrap}>
          <Head id="recur" n="03" label="The business model" title="Why teams keep paying.">
            The chain's security properties are not something we can charge for. The work around them is, and it repeats.
          </Head>
          <ol className="mt-10 lg:mt-12 grid grid-cols-1 gap-10 md:grid-cols-3 lg:gap-8">
            {[
              [
                'Every release re-runs the loop',
                'A release is only protected after it is published, verified and approved again. That cycle repeats with every deploy, so the value is a recurring one, not a one-off.',
              ],
              ['A plan is only worth rehearsing', 'Scheduled recovery drills prove the second route still works. A failover plan that is never run is a hope, not a plan.'],
              ['The live site can drift', 'Alerts that the live site stopped matching the approved release turn Fallback from a fire extinguisher into an early warning.'],
            ].map(([t, d], i) => (
              <li key={t} className="relative border-t border-hair-strong pt-6" data-reveal>
                <span className="font-mono text-sm text-dim">0{i + 1}</span>
                <h3 className="mt-3 font-display text-2xl font-semibold tracking-tight text-on-night">{t}</h3>
                <p className="mt-3 text-[1.0625rem] leading-relaxed text-on-night-muted">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* honest pricing + operations */}
      <section aria-labelledby="honest-h" className="border-t border-hair bg-void-2/60 py-10 sm:py-12 lg:py-14">
        <div className={wrap}>
          <Head id="honest" n="04" label="How it is priced" title="Priced honestly.">
            What is quoted here and what is not, and what it costs to run.
          </Head>
          <div className="mt-10 lg:mt-12 grid grid-cols-1 gap-px overflow-hidden rounded-3xl border border-hair bg-hair md:grid-cols-2">
            <div className="bg-void p-8 sm:p-10" data-reveal>
              <h3 className="font-display text-xl font-semibold tracking-tight text-on-night">Chain fees are read live</h3>
              <p className="mt-3 text-[1.0625rem] leading-relaxed text-on-night-muted">
                The TapeOut contracts set their own fees, and they can change. Fallback reads them from the chain at the moment you are about to sign and never hard-codes a number. Gas figures shown
                before publishing are labelled estimates.
              </p>
            </div>
            <div className="bg-void p-8 sm:p-10" data-reveal>
              <h3 className="font-display text-xl font-semibold tracking-tight text-on-night">Self-host is free because it costs us nothing</h3>
              <p className="mt-3 text-[1.0625rem] leading-relaxed text-on-night-muted">
                When you run the dashboard and recovery page yourself, there is no service to maintain on our side. That is why the open-source tier is free — not because it is a trial, but because it
                is genuinely yours to run.
              </p>
            </div>
            <div className="bg-void p-8 sm:p-10" data-reveal>
              <h3 className="font-display text-xl font-semibold tracking-tight text-on-night">Hosted tiers are where the margin is</h3>
              <p className="mt-3 text-[1.0625rem] leading-relaxed text-on-night-muted">
                The paid tiers automate the recurring work — CI publishing, scheduled drills, drift monitoring, a hosted recovery page, multi-approver flows — which is lightweight automation and
                monitoring over a static-content product.
              </p>
            </div>
            <div className="bg-void p-8 sm:p-10" data-reveal>
              <h3 className="font-display text-xl font-semibold tracking-tight text-on-night">Built on two providers for a reason</h3>
              <p className="mt-3 text-[1.0625rem] leading-relaxed text-on-night-muted">
                The dashboard runs on Railway and the recovery portal on Vercel, on purpose: one provider's outage cannot take both halves down. That separation is the same principle we sell.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* chain cost breakdown */}
      <section aria-labelledby="cost-h" className="border-t border-hair py-10 sm:py-12 lg:py-14">
        <div className={wrap}>
          <Head id="cost" n="05" label="The real cost" title="Where your OKB actually goes.">
            There are two separate costs: Fallback (free) and the chain (TapeOut + X Layer fees). None of the chain money touches Fallback — Fallback deploys no contracts and takes no cut.
          </Head>

          <div className="mt-10 lg:mt-12 overflow-hidden rounded-3xl border border-hair">
            <div className="grid grid-cols-1 gap-px bg-hair md:grid-cols-2">
              <div className="bg-void p-8 sm:p-10">
                <h3 className="font-display text-xl font-semibold tracking-tight text-on-night">One time, to set up your first release</h3>
                <ul className="mt-5 divide-y divide-hair border-y border-hair">
                  {[
                    ['Mint the transistor', '≈ 0.011 OKB', 'TapeOut transistor contract'],
                    ['Tape out your circuit', '≈ 0.001 OKB', 'TapeOut circuits contract'],
                    ['Open the container', '≈ 0.08 OKB', 'TapeOut container-opener contract — the on-chain storage account that holds your site'],
                    ['Publish the files (gas)', '≈ 0.0001 OKB', 'X Layer network (validators)'],
                  ].map(([what, amt, to]) => (
                    <li key={what} className="flex flex-col gap-1 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                      <span className="font-medium text-on-night">{what}</span>
                      <span className="text-right">
                        <span className="tnum font-semibold text-on-night">{amt}</span>
                        <span className="block text-sm text-on-night-muted">{to}</span>
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-sm text-on-night-muted">
                  Together roughly <strong className="text-on-night">0.09 OKB</strong> — a few dollars at current prices — for the first release.
                </p>
              </div>

              <div className="bg-void p-8 sm:p-10">
                <h3 className="font-display text-xl font-semibold tracking-tight text-on-night">Recurring, per release and per month</h3>
                <ul className="mt-5 divide-y divide-hair border-y border-hair">
                  {[
                    ['Re-publish a release (gas)', '≈ 0.0001 OKB', 'X Layer network — every time you publish'],
                    ['Name activation', '0 OKB today', 'TapeOut DomainBinding contract — a monthly fee the owner can change'],
                  ].map(([what, amt, to]) => (
                    <li key={what} className="flex flex-col gap-1 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                      <span className="font-medium text-on-night">{what}</span>
                      <span className="text-right">
                        <span className="tnum font-semibold text-on-night">{amt}</span>
                        <span className="block text-sm text-on-night-muted">{to}</span>
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-sm text-on-night-muted">
                  The activation fee is <strong className="text-on-night">0 OKB right now</strong>, but it is set by the TapeOut owner and can change — which is exactly why the dashboard reads it live
                  before you sign, and why it is shown as a line item, not a hidden surprise.
                </p>
              </div>
            </div>

            <div className="border-t border-hair bg-void-2/60 p-6 sm:p-8">
              <p className="text-[0.95rem] leading-relaxed text-on-night-muted">
                Amounts above are a <strong className="text-on-night">recent snapshot</strong>, not a quote. The TapeOut contracts and the network set their own prices, so the dashboard always reads
                the live fees at the moment you sign and shows every transaction, its recipient and its cost before you approve. Nothing is charged by Fallback.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* status + CTA */}
      <section aria-labelledby="status-h" className="py-10 sm:py-12 lg:py-14">
        <div className={wrap}>
          <div className="max-w-4xl">
            <Head id="status" n="06" label="Where this stands" title="Pre-release, and honest about it.">
              Fallback has no customers or case studies to point to, and no revenue has been booked. The pricing above is a plan, not traction. The deployed recovery portal reads X Layer mainnet live;
              publishing has been tested end to end on a local copy of X Layer with the real TapeOut contracts, and the first mainnet publication is still pending.
            </Head>
            <div className="mt-10 flex flex-wrap gap-3" data-reveal>
              <Button asChild size="lg" variant="night" className="rounded-full !text-void">
                <Link href="/login">
                  Operator sign-in <ArrowRight aria-hidden className="size-5" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="night-outline" className="rounded-full">
                <a href={cfg.recoveryOrigin}>Have a recovery link?</a>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
