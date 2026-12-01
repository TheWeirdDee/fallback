// Approval = an EIP-191 (personal_sign) signature by the configured approver over a canonical text that binds
// the exact release identity. It is an OFFCHAIN signed approval (DECISIONS D-008). It says "this key approved
// these bytes at this location", not "this code is safe".
import { recoverMessageAddress, getAddress, isAddress } from 'viem';
import { DIGEST_RE } from './canonical.ts';

export const APPROVAL_POLICY = 'fallback.approval-policy/1';

export interface ApprovalClaim {
  releaseId: string;
  manifestDigest: string;
  chainId: number;
  registry: string;
  container: string;
  circuits: string;
  tokenId: string;
  version: string;
  nonce: string; // 32 hex chars, single use
  issuedAt: string; // ISO-8601 UTC
}

const LINES = ['Fallback release approval', 'Policy', 'Release', 'Manifest digest', 'Chain ID', 'Registry', 'Container', 'Circuit', 'Version', 'Nonce', 'Issued at'] as const;

export function approvalMessage(c: ApprovalClaim): string {
  return [
    'Fallback release approval',
    `Policy: ${APPROVAL_POLICY}`,
    `Release: ${c.releaseId}`,
    `Manifest digest: ${c.manifestDigest}`,
    `Chain ID: ${c.chainId}`,
    `Registry: ${c.registry.toLowerCase()}`,
    `Container: ${c.container.toLowerCase()}`,
    `Circuit: ${c.circuits.toLowerCase()}#${c.tokenId}`,
    `Version: ${c.version}`,
    `Nonce: ${c.nonce}`,
    `Issued at: ${c.issuedAt}`,
    '',
    'Signing approves these exact files at this exact location as a recovery release.',
    'It does not state that the code is safe, audited or free of vulnerabilities.',
  ].join('\n');
}
void LINES;

export function newNonce(): string {
  const b = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
}

export function claimShapeErrors(c: ApprovalClaim): string[] {
  const e: string[] = [];
  if (!/^rel_[0-9a-f]{24}$/.test(c.releaseId)) e.push('releaseId malformed');
  if (!DIGEST_RE.test(c.manifestDigest)) e.push('manifestDigest malformed');
  if (!Number.isSafeInteger(c.chainId) || c.chainId <= 0) e.push('chainId invalid');
  for (const k of ['registry', 'container', 'circuits'] as const) if (!isAddress(c[k], { strict: false })) e.push(`${k} is not an address`);
  if (!/^[1-9][0-9]{0,40}$/.test(c.tokenId)) e.push('tokenId invalid');
  if (!/^[0-9a-f]{32}$/.test(c.nonce)) e.push('nonce must be 32 lowercase hex characters');
  if (Number.isNaN(Date.parse(c.issuedAt)) || new Date(c.issuedAt).toISOString() !== c.issuedAt) e.push('issuedAt must be an ISO-8601 UTC timestamp');
  return e;
}

export type ApprovalCheck = { ok: true; signer: string } | { ok: false; reason: 'SHAPE' | 'BAD_SIGNATURE' | 'WRONG_SIGNER' | 'EXPIRED' | 'FUTURE'; detail: string };

export const APPROVAL_MAX_AGE_MS = 15 * 60 * 1000; // a freshly issued approval must be submitted promptly

/** Verify signature + signer. `now` is injectable for tests. Freshness is enforced at submission, not for old recovery links. */
export async function verifyApproval(claim: ApprovalClaim, signature: `0x${string}`, expectedApprover: string, opts: { now?: number; requireFresh?: boolean } = {}): Promise<ApprovalCheck> {
  const shape = claimShapeErrors(claim);
  if (shape.length) return { ok: false, reason: 'SHAPE', detail: shape.join('; ') };
  let signer: string;
  try {
    signer = await recoverMessageAddress({ message: approvalMessage(claim), signature });
  } catch {
    return { ok: false, reason: 'BAD_SIGNATURE', detail: 'Signature could not be recovered.' };
  }
  if (getAddress(signer) !== getAddress(expectedApprover)) return { ok: false, reason: 'WRONG_SIGNER', detail: `Signed by ${getAddress(signer)}, not the configured approver.` };
  if (opts.requireFresh) {
    const now = opts.now ?? Date.now();
    const t = Date.parse(claim.issuedAt);
    if (t - now > 60_000) return { ok: false, reason: 'FUTURE', detail: 'Approval is dated in the future.' };
    if (now - t > APPROVAL_MAX_AGE_MS) return { ok: false, reason: 'EXPIRED', detail: 'Approval was issued more than 15 minutes ago; sign again.' };
  }
  return { ok: true, signer: getAddress(signer) };
}
