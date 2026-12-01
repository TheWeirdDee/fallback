import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import Link from 'next/link';
import { Button } from '@fallback/ui';
import { ProsePage } from '@/components/site/ProsePage';
import { publicConfig } from '@/lib/server-session';

export const metadata: Metadata = pageMeta({
  title: 'How Fallback works',
  description: 'The path of a release, what a visitor sees, what a matching result proves and does not prove, and how to get started.',
  path: '/how-it-works',
});

const TOC = [
  { id: 'path', label: 'The path of a release' },
  { id: 'visitor', label: 'What a visitor sees' },
  { id: 'trust', label: 'What you are trusting' },
  { id: 'proves', label: 'What a match means' },
  { id: 'cannot', label: 'What it can’t restore' },
  { id: 'costs', label: 'Costs and requirements' },
  { id: 'get-started', label: 'Get started' },
  { id: 'status', label: 'Where this stands today' },
];

export default function HowItWorksPage() {
  const cfg = publicConfig();
  return (
    <ProsePage
      title="How Fallback works"
      intro="Fallback keeps a separately retrievable copy of the static website release you approved, and lets anyone check that copy against your record without trusting your website, our dashboard, or us."
      toc={TOC}
    >
      <section id="path" aria-labelledby="path-h">
        <h2 id="path-h">The path of a release</h2>
        <ol>
          <li>
            <strong>Select and validate.</strong> You give Fallback a static build (a .zip or a folder). It rejects unsafe paths (such as <code className="mono">../</code>), symbolic links, encrypted
            or oversized entries, server-side scripts, key files and anything that looks like a secret, and it builds a list of every file with its SHA-256 hash. That list, the <em>manifest</em>, is
            canonical: the same build always produces the same digest.
          </li>
          <li>
            <strong>Publish.</strong> Your own wallet writes the files, and then the manifest, to your container on the X Layer blockchain through TapeOut. Every transaction is shown to you and
            confirmed in your wallet. Fallback never holds a private key. A submitted transaction is not treated as published: the release only moves on once the chain has confirmed it.
          </li>
          <li>
            <strong>Verify independently.</strong> A separate process, which never sees your upload, reads everything back from the blockchain through at least two independent node operators at one
            pinned block, recomputes every hash, and compares the result with the manifest. Any difference, missing file or extra file is a failure.
          </li>
          <li>
            <strong>Approve.</strong> Only after a successful verification can you approve. You sign a message in your wallet that binds your approval to the exact manifest, chain, contract and
            container. Approving a new release marks the previous one as superseded; history is kept.
          </li>
          <li>
            <strong>Share.</strong> Fallback gives you a recovery link. Publish it somewhere that does not depend on your website: your documentation, a status page, a pinned announcement. Distribute
            it <em>before</em> an incident.
          </li>
        </ol>
      </section>

      <section id="visitor" aria-labelledby="visitor-h">
        <h2 id="visitor-h">What a visitor sees</h2>
        <p>
          The visitor opens the link. No account, no wallet, nothing to install. Their own browser reads your approved release from the blockchain and compares it with the record in the link, then
          shows one plain result:
        </p>
        <ul>
          <li>
            <strong>Files match the recorded manifest.</strong> A button opens the static copy in a sandbox.
          </li>
          <li>
            <strong>File mismatch.</strong> At least one file differs from, or is not part of, the approved release. The copy is not opened.
          </li>
          <li>
            <strong>Cannot independently confirm.</strong> The check could not finish: the nodes disagreed, were unreachable, or files were missing. Nothing is shown as verified.
          </li>
        </ul>
        <p>
          Every result shows when it was checked, and every successful result lists what a match does and does not mean. A notice explains that anything needing your original servers will not work in
          the copy.
        </p>
      </section>

      <section id="trust" aria-labelledby="trust-h">
        <h2 id="trust-h">What you are trusting</h2>
        <ul>
          <li>
            <strong>The X Layer blockchain</strong> and that at least two independent node operators are honest. Only two operators are configured by default; if either is unreachable, visitors see
            “cannot confirm” rather than a guess.
          </li>
          <li>
            <strong>The TapeOut contracts.</strong> They are upgradeable. Fallback pins the implementations it reviewed and refuses to read if they change.
          </li>
          <li>
            <strong>Your own wallet and team.</strong> A matching result cannot tell whether you approved something you should not have.
          </li>
          <li>
            <strong>The recovery link.</strong> It is the trust anchor. Anyone can create a link that names a different approver, so users must get yours from a channel they already trust. The page
            shows the approver’s address so it can be compared.
          </li>
          <li>
            <strong>Publishing is not forever.</strong> The container’s owner can change or remove files later. Fallback reports that as a mismatch.
          </li>
        </ul>
      </section>

      <section id="proves" aria-labelledby="proves-h">
        <h2 id="proves-h">What a match means</h2>
        <p>
          <strong>It shows</strong> that the files read from the blockchain have exactly the hashes and sizes in the manifest you approved, and that your configured wallet signed that approval for
          that location.
        </p>
        <p>
          <strong>It does not show</strong> that the code is free of bugs, vulnerabilities or malicious logic; that your team or wallet was not compromised when you approved; that this is your newest
          release; or that any backend, API or account system works. Fallback is not an audit and is not a malware scanner.
        </p>
      </section>

      <section id="cannot" aria-labelledby="cannot-h">
        <h2 id="cannot-h">What it can’t restore</h2>
        <p>
          A recovery copy is a static set of files: HTML, CSS, JavaScript, images and fonts. It is not a restored application. Databases, private APIs, authentication, payments, wallet state and other
          backend services are out of scope, and visitors are told so every time. The viewer runs your site in a sandbox that blocks network access and adds no wallet. Browser extensions that visitors
          installed themselves may still add their own code to frames; Fallback cannot control that.
        </p>
      </section>

      <section id="costs" aria-labelledby="costs-h">
        <h2 id="costs-h">Costs and requirements</h2>
        <p>
          You need a wallet that can sign on X Layer, a TapeOut circuit that wallet owns (opened and activated), and a small amount of OKB for fees. The dashboard reads the fees from the chain at the
          moment you are about to sign, because they can be changed by the contract’s owner. We do not quote prices here for that reason. Gas figures shown before publishing are labelled estimates.
        </p>
      </section>

      <section id="get-started" aria-labelledby="get-started-h">
        <h2 id="get-started-h">Get started</h2>
        <p>Fallback is self-hosted today: you run two small web apps, the dashboard and the recovery page, on two different addresses, so that an incident on one cannot take the other with it.</p>
        <ol>
          <li>Install Node.js 22.13 or newer and get the project files.</li>
          <li>
            Run <code className="mono">npm install</code>.
          </li>
          <li>
            Set <code className="mono">FALLBACK_OPERATOR_ADDRESS</code> to your wallet’s address, and set the dashboard and recovery origins to your two addresses (they must differ). Details are in{' '}
            <code className="mono">RUNBOOK.md</code>.
          </li>
          <li>
            Run <code className="mono">npm run build</code> and <code className="mono">npm run start</code>.
          </li>
          <li>Open the dashboard, sign in with your wallet, and follow the steps: new release, publish, verify, approve, share.</li>
        </ol>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild size="lg" variant="night" className="rounded-full !text-void">
            <Link href="/login">Operator sign-in</Link>
          </Button>
          <Button asChild size="lg" variant="night-outline" className="rounded-full">
            <a href={cfg.recoveryOrigin}>Have a recovery link?</a>
          </Button>
        </div>
      </section>

      <section id="status" aria-labelledby="status-h">
        <h2 id="status-h">Where this stands today</h2>
        <p>
          Fallback is pre-release software. The deployed recovery portal reads X Layer mainnet live. Publishing has been tested end to end on a local copy of X Layer with the real TapeOut contracts,
          including the failure cases above; the first release published to mainnet is still pending. It has not been independently audited, and has no customers or case studies. See{' '}
          <Link href="/disclosures">limits and disclosures</Link>.
        </p>
      </section>
    </ProsePage>
  );
}
