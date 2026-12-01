import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import Link from 'next/link';
import { ProsePage } from '@/components/site/ProsePage';

export const metadata: Metadata = pageMeta({ title: 'Limits and disclosures', description: 'What Fallback does not promise, who it depends on, and the status of the project.', path: '/disclosures' });

export default function DisclosuresPage() {
  return (
    <ProsePage
      title="Limits and disclosures"
      intro="Plain statements about what Fallback does not promise. This is not legal advice, and no terms of service have been published for this pre-release software."
    >
      <section aria-labelledby="d1">
        <h2 id="d1">Status</h2>
        <ul>
          <li>
            Pre-release software. The deployed recovery portal reads X Layer mainnet live; publishing is tested end to end on a local copy of X Layer; the first release published to mainnet is
            pending.
          </li>
          <li>Not independently audited or penetration-tested.</li>
          <li>No customers, adoption figures, uptime figures or testimonials exist, and none are claimed.</li>
          <li>Accessibility was checked with automated tools only; no screen-reader, Firefox, Safari or physical-device testing has been done.</li>
        </ul>
      </section>
      <section aria-labelledby="d2">
        <h2 id="d2">What Fallback does not promise</h2>
        <ul>
          <li>
            It does not guarantee recovery. A recovery copy can be unavailable if the blockchain nodes are unreachable, the contracts change, or the host serving the recovery portal is down. Host the
            portal separately from your main site (ideally on a different domain and provider).
          </li>
          <li>It does not guarantee that approved code is safe. A matching result means the bytes equal the approved release, nothing more.</li>
          <li>It does not restore backends, databases, accounts or APIs.</li>
          <li>It does not make a website immutable. The container’s owner can change or remove files; Fallback reports that as a mismatch.</li>
          <li>It is not a replacement for ordinary backups, security reviews or incident response.</li>
        </ul>
      </section>
      <section aria-labelledby="d3">
        <h2 id="d3">Things you depend on that Fallback does not control</h2>
        <ul>
          <li>The X Layer blockchain and its public node operators.</li>
          <li>The TapeOut contracts, which are upgradeable by their owner. Fallback pins the implementations it reviewed and refuses to read if they change.</li>
          <li>Network fees, which are set by contract owners and the network and can change.</li>
          <li>Your wallet software and the security of your signing keys.</li>
        </ul>
      </section>
      <section aria-labelledby="d4">
        <h2 id="d4">Public data</h2>
        <p>
          Files you publish go onto a public blockchain. Anyone can read them, and they cannot be reliably deleted. Do not publish anything private. Fallback’s secret check catches common mistakes
          only and does not guarantee a build contains no secrets.
        </p>
      </section>
      <section aria-labelledby="d5">
        <h2 id="d5">Test environments</h2>
        <p>When a page says “Fork test environment · not X Layer mainnet”, everything shown there happened on a local copy of the chain for testing. Nothing on that page is a mainnet transaction.</p>
      </section>
      <section aria-labelledby="d6">
        <h2 id="d6">More</h2>
        <p>
          <Link href="/how-it-works">How Fallback works</Link> · <Link href="/privacy">Privacy</Link>
        </p>
      </section>
    </ProsePage>
  );
}
