// A recovery link is self-contained: it carries the release identity and the approver's signature, so a visitor's
// browser can verify everything from (link + chain) without the operator dashboard. The link IS the trust anchor and
// must be distributed out-of-band BEFORE an incident (DECISIONS D-009).
import { z } from 'zod';
import { DIGEST_RE } from './canonical.ts';
import { approvalMessage, type ApprovalClaim } from './approval.ts';

const addr = z.string().regex(/^0x[0-9a-fA-F]{40}$/);
export const RecoveryPayloadSchema = z.object({
  v: z.literal(1),
  env: z.enum(['mainnet', 'fork']),
  chainId: z.number().int().positive(),
  registry: addr,
  container: addr,
  circuits: addr,
  tokenId: z.string().regex(/^[1-9][0-9]{0,40}$/),
  /** processor number + area code give the on-chain name; kept so the viewer can show the canonical name */
  name: z.string().regex(/^[1-9][0-9]*\.[0-9]+\.[0-9]+\.tape$/),
  releaseId: z.string().regex(/^rel_[0-9a-f]{24}$/),
  manifestDigest: z.string().regex(DIGEST_RE),
  version: z.string().min(1).max(64),
  publisher: z.string().min(1).max(80),
  approver: addr,
  nonce: z.string().regex(/^[0-9a-f]{32}$/),
  issuedAt: z.string(),
  signature: z.string().regex(/^0x[0-9a-fA-F]{130}$/),
});
export type RecoveryPayload = z.infer<typeof RecoveryPayloadSchema>;

function b64urlEncode(s: string): string {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlDecode(s: string): string {
  const pad = s.length % 4 === 0 ? '' : '='.repeat(4 - (s.length % 4));
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/') + pad);
  return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

export const encodeRecoveryPayload = (p: RecoveryPayload): string => b64urlEncode(JSON.stringify(RecoveryPayloadSchema.parse(p)));

export type DecodeResult = { ok: true; payload: RecoveryPayload } | { ok: false; reason: string };
export function decodeRecoveryPayload(token: string): DecodeResult {
  if (token.length === 0 || token.length > 4096) return { ok: false, reason: 'Link data is missing or too long.' };
  if (!/^[A-Za-z0-9_-]+$/.test(token)) return { ok: false, reason: 'Link data contains invalid characters.' };
  try {
    const parsed = RecoveryPayloadSchema.safeParse(JSON.parse(b64urlDecode(token)));
    return parsed.success ? { ok: true, payload: parsed.data } : { ok: false, reason: 'Link data is not a valid Fallback recovery link.' };
  } catch {
    return { ok: false, reason: 'Link data could not be decoded.' };
  }
}

export function claimFromPayload(p: RecoveryPayload): ApprovalClaim {
  return {
    releaseId: p.releaseId,
    manifestDigest: p.manifestDigest,
    chainId: p.chainId,
    registry: p.registry,
    container: p.container,
    circuits: p.circuits,
    tokenId: p.tokenId,
    version: p.version,
    nonce: p.nonce,
    issuedAt: p.issuedAt,
  };
}
export const messageFromPayload = (p: RecoveryPayload): string => approvalMessage(claimFromPayload(p));

/** Recovery URL: the payload is in the URL fragment, so it is never sent to any server, including the recovery host. */
export function buildRecoveryUrl(origin: string, p: RecoveryPayload): string {
  return `${origin.replace(/\/+$/, '')}/r#${encodeRecoveryPayload(p)}`;
}
