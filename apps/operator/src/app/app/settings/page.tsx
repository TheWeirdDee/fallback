import { Card, CardBody, CardHeader, CopyValue, KeyValue, PageHeader } from '@fallback/ui';
import { KERNEL_PIN } from '@fallback/chain';
import { appConfig } from '@/lib/config';
import { requireOperatorPage } from '@/lib/server-session';

export const metadata = { title: 'Settings' };
export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  await requireOperatorPage();
  const c = appConfig();
  const ch = c.chain;
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <PageHeader
        title="Settings"
        description="Read-only. Configuration is set through environment variables; see RUNBOOK.md. Changing the approver or pinned contracts is a trust change and needs a restart."
      />
      <Card aria-labelledby="op-h">
        <CardHeader id="op-h" title="Operator and approver" />
        <CardBody>
          <KeyValue
            items={[
              {
                label: 'Configured operator wallet',
                value: c.operatorAddress ? <CopyValue value={c.operatorAddress} label="operator address" /> : 'Not configured',
                hint: 'The only wallet that can sign in, publish and approve. Single approver policy: fallback.approval-policy/1.',
              },
              { label: 'Recovery origin', value: <span className="mono break-all">{c.recoveryOrigin}</span>, hint: 'Must be a different origin from this dashboard.' },
              { label: 'Dashboard origin', value: <span className="mono break-all">{c.operatorOrigin}</span> },
            ]}
          />
        </CardBody>
      </Card>
      <Card aria-labelledby="chain-h">
        <CardHeader id="chain-h" title="Chain and pinned contracts" description="Re-verified against live chain data; implementations are checked on every read." />
        <CardBody>
          <KeyValue
            items={[
              { label: 'Environment', value: ch.environment === 'mainnet' ? 'X Layer mainnet' : 'Fork test environment (not mainnet)' },
              { label: 'Chain ID', value: <span className="mono">{ch.chainId}</span> },
              { label: 'SiteRegistry (proxy)', value: <CopyValue value={ch.registry} label="registry address" /> },
              { label: 'Accepted registry implementation', value: <span className="mono break-all">{ch.expectedImpl[ch.registry.toLowerCase()]?.join(', ')}</span> },
              { label: 'Payment contract (proxy)', value: <CopyValue value={ch.binding} label="payment contract address" /> },
              { label: 'Accepted payment implementation', value: <span className="mono break-all">{ch.expectedImpl[ch.binding.toLowerCase()]?.join(', ')}</span> },
              { label: 'Container opener', value: <CopyValue value={ch.opener} label="opener address" /> },
              { label: 'Processor factory', value: <CopyValue value={ch.factory} label="factory address" /> },
              {
                label: 'Read nodes',
                value: (
                  <ul className="space-y-1">
                    {ch.rpcs.map((u) => (
                      <li key={u} className="mono break-all">
                        {u}
                      </li>
                    ))}
                  </ul>
                ),
                hint: 'Reads need exact agreement from at least two operators.',
              },
              { label: 'TapeKit kernel', value: <span className="mono break-all">{KERNEL_PIN}</span>, hint: 'Vendored, hash-checked source; see packages/tapekit-kernel/PINNED.md.' },
            ]}
          />
        </CardBody>
      </Card>
    </div>
  );
}
