import { CheckCircle2, XCircle } from 'lucide-react';
import { Callout, Card, CardBody, CardHeader, CopyValue, Disclosure, KeyValue, Provenance } from '@fallback/ui';
import { fmtBytes } from '@/lib/labels';

export interface InventoryFile {
  path: string;
  size: number;
  contentType: string | null;
  status: 'accepted' | 'rejected';
  issues: Array<{ code: string; message: string }>;
}
export interface ValidationView {
  ok: boolean;
  files: InventoryFile[];
  globalIssues: Array<{ code: string; message: string }>;
  warnings: Array<{ code: string; message: string; paths?: string[]; detail?: string[] }>;
  totals: { files: number; acceptedFiles: number; rejectedFiles: number; acceptedBytes: number };
  disclaimer: string;
}

export function BuildInventory({
  v,
  manifestDigest,
  releaseId,
  version,
  commit,
}: {
  v: ValidationView;
  manifestDigest: string | null;
  releaseId: string | null;
  version: string;
  commit: string | null;
}) {
  return (
    <Card aria-labelledby="inv-h">
      <CardHeader
        id="inv-h"
        title="Build inventory"
        description={
          v.ok
            ? `${v.totals.acceptedFiles} files · ${fmtBytes(v.totals.acceptedBytes)} · all passed validation`
            : `${v.totals.rejectedFiles} file${v.totals.rejectedFiles === 1 ? '' : 's'} rejected. Nothing was published.`
        }
      />
      <CardBody className="space-y-5">
        {v.globalIssues.map((g, i) => (
          <Callout key={i} tone="danger" role="alert" title="Build rejected">
            {g.message}
          </Callout>
        ))}
        {v.warnings.map((w, i) => (
          <Callout key={i} tone="warning" title={w.code === 'ROOT_FOLDER_STRIPPED' || w.code === 'PATH_NORMALIZED' ? 'Adjusted for you' : 'Limitation of the recovery copy'}>
            <p>{w.message}</p>
            {w.paths?.length ? (
              <p className="mono mt-1 break-all text-xs">
                {w.paths.slice(0, 5).join(', ')}
                {w.paths.length > 5 ? ` and ${w.paths.length - 5} more` : ''}
              </p>
            ) : null}
            {w.detail?.length ? <p className="mono mt-1 break-all text-xs">{w.detail.slice(0, 5).join('; ')}</p> : null}
          </Callout>
        ))}
        <div tabIndex={0} role="region" aria-label="Build files table (scrollable)" className="relative overflow-x-auto rounded-lg border border-line">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <caption className="sr-only">Files in the build with validation status</caption>
            <thead className="bg-raised text-muted">
              <tr>
                <th scope="col" className="px-4 py-2 font-medium">
                  Path
                </th>
                <th scope="col" className="px-4 py-2 font-medium">
                  Type
                </th>
                <th scope="col" className="px-4 py-2 text-right font-medium">
                  Size
                </th>
                <th scope="col" className="px-4 py-2 font-medium">
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              {v.files.map((f, i) => (
                <tr key={i} className="border-t border-line align-top">
                  <th scope="row" className="mono break-all px-4 py-2 font-normal">
                    {f.path}
                  </th>
                  <td className="px-4 py-2 text-muted">{f.contentType?.split(';')[0] ?? '—'}</td>
                  <td className="tnum px-4 py-2 text-right">{fmtBytes(f.size)}</td>
                  <td className="px-4 py-2">
                    {f.status === 'accepted' ? (
                      <span className="inline-flex items-center gap-1.5 text-success">
                        <CheckCircle2 aria-hidden className="size-4" />
                        Accepted
                      </span>
                    ) : (
                      <div>
                        <span className="inline-flex items-center gap-1.5 font-medium text-danger">
                          <XCircle aria-hidden className="size-4" />
                          Rejected
                        </span>
                        <ul className="mt-1 list-disc pl-5 text-xs text-ink">
                          {f.issues.map((x, j) => (
                            <li key={j}>{x.message}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="max-w-prose text-xs text-muted">{v.disclaimer}</p>
        {manifestDigest ? (
          <Disclosure summary="Technical details: manifest digest and release identity">
            <KeyValue
              items={[
                {
                  label: (
                    <>
                      Version
                      <Provenance kind="supplied" />
                    </>
                  ),
                  value: <span className="mono">{version}</span>,
                },
                {
                  label: (
                    <>
                      Source commit
                      <Provenance kind="supplied" />
                    </>
                  ),
                  value: commit ? <span className="mono">{commit}</span> : 'Not provided',
                },
                {
                  label: (
                    <>
                      Manifest digest
                      <Provenance kind="derived" />
                    </>
                  ),
                  value: <CopyValue value={manifestDigest} label="manifest digest" />,
                  hint: 'SHA-256 of the canonical manifest. An application digest: not an on-chain file hash, a transaction hash or a signature.',
                },
                {
                  label: (
                    <>
                      Release id
                      <Provenance kind="derived" />
                    </>
                  ),
                  value: releaseId ? <CopyValue value={releaseId} label="release id" /> : 'Assigned when the container is chosen',
                },
              ]}
            />
          </Disclosure>
        ) : null}
      </CardBody>
    </Card>
  );
}
