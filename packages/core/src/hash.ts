// SHA-256 and hex helpers. Uses WebCrypto (Node >= 20 and all browsers) so the same code runs in the
// operator server and in the recovery viewer. Known vectors are asserted in test/hash.test.ts.

const HEX = '0123456789abcdef';

export function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (const b of bytes) out += HEX[b >> 4]! + HEX[b & 15]!;
  return out;
}

export function hexToBytes(hex: string): Uint8Array {
  const h = hex.startsWith('0x') ? hex.slice(2) : hex;
  if (h.length % 2 !== 0 || /[^0-9a-fA-F]/.test(h)) throw new Error('invalid hex');
  const out = new Uint8Array(h.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(h.slice(i * 2, i * 2 + 2), 16);
  return out;
}

/** Lowercase hex SHA-256 (no prefix). */
export async function sha256Hex(data: Uint8Array | string): Promise<string> {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data;
  // Copy into a fresh ArrayBuffer-backed view so SharedArrayBuffer-backed inputs are accepted by subtle.digest.
  const digest = await crypto.subtle.digest('SHA-256', new Uint8Array(bytes));
  return bytesToHex(new Uint8Array(digest));
}

/** `0x`-prefixed SHA-256, the format SiteRegistry stores (bytes32). */
export async function sha256Prefixed(data: Uint8Array | string): Promise<string> {
  return '0x' + (await sha256Hex(data));
}

export const SHA256_RE = /^[0-9a-f]{64}$/;
export const ZERO_SHA256 = '0x' + '0'.repeat(64);
