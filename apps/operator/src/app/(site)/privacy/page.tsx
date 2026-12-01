import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import Link from 'next/link';
import { ProsePage } from '@/components/site/ProsePage';

export const metadata: Metadata = pageMeta({ title: 'Privacy', description: 'What Fallback stores and what it does not collect.', path: '/privacy' });

export default function PrivacyPage() {
  return (
    <ProsePage
      title="Privacy"
      intro="What the software stores and what it does not collect. Fallback is self-hosted, so whoever runs an instance controls its data. This describes what the software itself does."
    >
      <section aria-labelledby="p1">
        <h2 id="p1">Visitors using a recovery link</h2>
        <ul>
          <li>No account, no sign-in and no cookies. The recovery page sets and reads no cookies.</li>
          <li>
            The details of the link stay in the part of the address after the <code className="mono">#</code>, which browsers never send to any server, including the recovery page’s own host.
          </li>
          <li>No analytics, advertising or tracking scripts are included.</li>
          <li>
            <strong>Your browser talks to blockchain node operators directly</strong> to read the release. Those operators can see your IP address and which on-chain data you requested. This is how
            public blockchain reads work; Fallback cannot hide it.
          </li>
        </ul>
      </section>
      <section aria-labelledby="p2">
        <h2 id="p2">Operators using the dashboard</h2>
        <ul>
          <li>The configured wallet address, and a session cookie (httpOnly, same-site strict, eight hours) after you sign in by signing a message. No password is stored.</li>
          <li>The static builds you upload, release records, verification evidence, approvals and an event history, stored in a database file on the machine running the dashboard.</li>
          <li>Private keys and seed phrases are never requested, sent or stored.</li>
        </ul>
      </section>
      <section aria-labelledby="p3">
        <h2 id="p3">Public pages like this one</h2>
        <p>No sign-in is needed and no wallet is contacted. These pages set no cookies of their own.</p>
      </section>
      <section aria-labelledby="p4">
        <h2 id="p4">More</h2>
        <p>
          <Link href="/disclosures">Limits and disclosures</Link> · <Link href="/how-it-works">How Fallback works</Link>
        </p>
      </section>
    </ProsePage>
  );
}
