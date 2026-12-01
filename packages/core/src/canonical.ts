// Canonical JSON used for every digest. Rules (documented in docs/architecture/manifest.md):
//  - UTF-8, no whitespace, object keys sorted by UTF-16 code units (RFC 8785 ordering),
//  - only: null, boolean, string, safe integers, arrays, plain objects. No floats, undefined, NaN, bigint, Date.
//  - strings must be well-formed Unicode (no lone surrogates).
// Digest format is the literal string `sha256:<64 lowercase hex>`. It is an APPLICATION digest and is never
// interchangeable with an on-chain file hash (`0x…`), a transaction hash or an approval signature.
import { sha256Hex } from './hash.ts';

export function canonicalJson(value: unknown): string {
  return ser(value, '$');
}

function ser(v: unknown, at: string): string {
  if (v === null) return 'null';
  switch (typeof v) {
    case 'boolean':
      return v ? 'true' : 'false';
    case 'number':
      if (!Number.isSafeInteger(v)) throw new Error(`canonicalJson: ${at} is not a safe integer`);
      return String(v);
    case 'string':
      if (!v.isWellFormed()) throw new Error(`canonicalJson: ${at} contains a lone surrogate`);
      return JSON.stringify(v);
    case 'object': {
      if (Array.isArray(v)) return '[' + v.map((x, i) => ser(x, `${at}[${i}]`)).join(',') + ']';
      const proto = Object.getPrototypeOf(v);
      if (proto !== Object.prototype && proto !== null) throw new Error(`canonicalJson: ${at} is not a plain object`);
      const keys = Object.keys(v as object).sort();
      return (
        '{' +
        keys
          .map((k) => {
            const val = (v as Record<string, unknown>)[k];
            if (val === undefined) throw new Error(`canonicalJson: ${at}.${k} is undefined`);
            return JSON.stringify(k) + ':' + ser(val, `${at}.${k}`);
          })
          .join(',') +
        '}'
      );
    }
    default:
      throw new Error(`canonicalJson: ${at} has unsupported type ${typeof v}`);
  }
}

export async function digestOf(value: unknown): Promise<string> {
  return 'sha256:' + (await sha256Hex(canonicalJson(value)));
}

export const DIGEST_RE = /^sha256:[0-9a-f]{64}$/;
