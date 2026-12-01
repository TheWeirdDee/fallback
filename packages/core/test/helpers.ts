// Test-only raw ZIP builder: lets tests produce hostile or unusual archives that normal tools refuse to write.
import { deflateSync } from 'fflate';
import { crc32 } from '../src/zip.ts';

export interface TestEntry {
  name: string | Uint8Array;
  data?: Uint8Array | string;
  method?: 0 | 8;
  /** override declared uncompressed size (decompression-bomb tests) */
  declaredSize?: number;
  flags?: number;
  externalAttr?: number;
  versionMadeBy?: number;
  crc?: number;
  raw?: Uint8Array; // raw compressed data override
}

const enc = new TextEncoder();
const u16 = (n: number) => new Uint8Array([n & 255, (n >> 8) & 255]);
const u32 = (n: number) => new Uint8Array([n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255]);
const cat = (...p: Uint8Array[]) => {
  const o = new Uint8Array(p.reduce((s, x) => s + x.length, 0));
  let i = 0;
  for (const x of p) {
    o.set(x, i);
    i += x.length;
  }
  return o;
};

export function makeZip(entries: TestEntry[]): Uint8Array {
  const locals: Uint8Array[] = [];
  const cds: Uint8Array[] = [];
  let off = 0;
  for (const e of entries) {
    const nameBytes = typeof e.name === 'string' ? enc.encode(e.name) : e.name;
    const data = typeof e.data === 'string' ? enc.encode(e.data) : (e.data ?? new Uint8Array());
    const method = e.method ?? 8;
    const comp = e.raw ?? (method === 0 ? data : deflateSync(data));
    const crc = e.crc ?? crc32(data);
    const usize = e.declaredSize ?? data.length;
    const flags = e.flags ?? 0x800; // UTF-8 names by default
    const local = cat(u32(0x04034b50), u16(20), u16(flags), u16(method), u16(0), u16(0), u32(crc), u32(comp.length), u32(usize), u16(nameBytes.length), u16(0), nameBytes, comp);
    const cd = cat(
      u32(0x02014b50),
      u16(e.versionMadeBy ?? 0x031e),
      u16(20),
      u16(flags),
      u16(method),
      u16(0),
      u16(0),
      u32(crc),
      u32(comp.length),
      u32(usize),
      u16(nameBytes.length),
      u16(0),
      u16(0),
      u16(0),
      u16(0),
      u32(e.externalAttr ?? 0),
      u32(off),
      nameBytes,
    );
    locals.push(local);
    cds.push(cd);
    off += local.length;
  }
  const cdAll = cat(...cds);
  const eocd = cat(u32(0x06054b50), u16(0), u16(0), u16(entries.length), u16(entries.length), u32(cdAll.length), u32(off), u16(0));
  return cat(...locals, cdAll, eocd);
}

export const text = (s: string) => enc.encode(s);
export const SYMLINK_ATTR = (0o120777 << 16) >>> 0;
