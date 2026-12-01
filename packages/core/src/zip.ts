// Minimal, defensive ZIP reader. We parse the central directory ourselves (instead of trusting a general
// unzip) so we can reject: symlinks, encryption, zip64, unsupported compression, ambiguous name encodings,
// overlapping/oversized entries and decompression bombs *before* and *while* expanding.
import { Inflate } from 'fflate';

export interface ZipLimits {
  maxArchiveBytes: number;
  maxFiles: number;
  maxFileBytes: number;
  maxExpandedBytes: number;
}

export type ZipIssueCode =
  | 'ARCHIVE_TOO_LARGE'
  | 'NOT_A_ZIP'
  | 'ZIP64_UNSUPPORTED'
  | 'TOO_MANY_ENTRIES'
  | 'CORRUPT_DIRECTORY'
  | 'ENTRY_ENCRYPTED'
  | 'ENTRY_SYMLINK'
  | 'ENTRY_COMPRESSION'
  | 'ENTRY_NAME_ENCODING'
  | 'ENTRY_TOO_LARGE'
  | 'EXPANDED_TOO_LARGE'
  | 'ENTRY_CRC'
  | 'ENTRY_SIZE_MISMATCH'
  | 'ENTRY_BOUNDS'
  | 'ENTRY_CORRUPT';

export interface ZipIssue {
  code: ZipIssueCode;
  message: string;
  entry?: string;
}
export interface ZipEntryData {
  name: string;
  bytes: Uint8Array;
}
export interface ZipReadResult {
  entries: ZipEntryData[];
  issues: ZipIssue[];
  directories: number;
  fatal: boolean;
}

const SIG_EOCD = 0x06054b50;
const SIG_CEN = 0x02014b50;
const SIG_LOC = 0x04034b50;

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]!) & 255]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

class LimitError extends Error {}

function inflateLimited(data: Uint8Array, limit: number): Uint8Array {
  const parts: Uint8Array[] = [];
  let total = 0;
  const inf = new Inflate((chunk) => {
    total += chunk.length;
    if (total > limit) throw new LimitError('limit');
    parts.push(chunk);
  });
  inf.push(data, true);
  const out = new Uint8Array(total);
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

export function readZip(zip: Uint8Array, limits: ZipLimits): ZipReadResult {
  const res: ZipReadResult = { entries: [], issues: [], directories: 0, fatal: false };
  const fatal = (code: ZipIssueCode, message: string): ZipReadResult => {
    res.issues.push({ code, message });
    res.fatal = true;
    return res;
  };
  if (zip.length > limits.maxArchiveBytes) return fatal('ARCHIVE_TOO_LARGE', `Archive is ${zip.length} bytes; the limit is ${limits.maxArchiveBytes}.`);
  if (zip.length < 22) return fatal('NOT_A_ZIP', 'File is too small to be a ZIP archive.');
  const dv = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);

  let eocd = -1;
  for (let i = zip.length - 22; i >= Math.max(0, zip.length - 22 - 0xffff); i--) {
    if (dv.getUint32(i, true) === SIG_EOCD) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) return fatal('NOT_A_ZIP', 'No ZIP end-of-central-directory record found.');
  const total = dv.getUint16(eocd + 10, true);
  const cdSize = dv.getUint32(eocd + 12, true);
  const cdOff = dv.getUint32(eocd + 16, true);
  if (total === 0xffff || cdSize === 0xffffffff || cdOff === 0xffffffff) return fatal('ZIP64_UNSUPPORTED', 'ZIP64 archives are not supported.');
  if (total > limits.maxFiles * 2 + 64) return fatal('TOO_MANY_ENTRIES', `Archive declares ${total} entries; the file limit is ${limits.maxFiles}.`);
  if (cdOff + cdSize > eocd) return fatal('CORRUPT_DIRECTORY', 'Central directory points outside the archive.');

  const dec = new TextDecoder('utf-8', { fatal: true });
  let p = cdOff;
  let expanded = 0;
  const seenRanges: Array<[number, number]> = [];
  for (let n = 0; n < total; n++) {
    if (p + 46 > cdOff + cdSize || dv.getUint32(p, true) !== SIG_CEN) return fatal('CORRUPT_DIRECTORY', 'Central directory entry is malformed.');
    const versionMadeBy = dv.getUint16(p + 4, true);
    const flags = dv.getUint16(p + 8, true);
    const method = dv.getUint16(p + 10, true);
    const crc = dv.getUint32(p + 16, true);
    const csize = dv.getUint32(p + 20, true);
    const usize = dv.getUint32(p + 24, true);
    const nlen = dv.getUint16(p + 28, true);
    const xlen = dv.getUint16(p + 30, true);
    const clen = dv.getUint16(p + 32, true);
    const extAttr = dv.getUint32(p + 38, true);
    const lho = dv.getUint32(p + 42, true);
    const nameBytes = zip.subarray(p + 46, p + 46 + nlen);
    p += 46 + nlen + xlen + clen;
    if (p > cdOff + cdSize) return fatal('CORRUPT_DIRECTORY', 'Central directory entry overruns the directory.');

    const utf8Flag = (flags & 0x800) !== 0;
    const ascii = nameBytes.every((b) => b < 0x80);
    let name: string;
    if (!ascii && !utf8Flag) {
      res.issues.push({
        code: 'ENTRY_NAME_ENCODING',
        message: 'File name uses a legacy (non-UTF-8) encoding that cannot be interpreted unambiguously.',
        entry: Array.from(nameBytes, (b) => (b < 0x80 ? String.fromCharCode(b) : '?')).join(''),
      });
      continue;
    }
    try {
      name = dec.decode(nameBytes);
    } catch {
      res.issues.push({ code: 'ENTRY_NAME_ENCODING', message: 'File name is not valid UTF-8.' });
      continue;
    }
    if (name.endsWith('/')) {
      res.directories++;
      continue;
    }
    if (flags & 1) {
      res.issues.push({ code: 'ENTRY_ENCRYPTED', message: 'Entry is encrypted.', entry: name });
      continue;
    }
    const hostUnix = versionMadeBy >> 8 === 3;
    if (hostUnix && ((extAttr >>> 16) & 0o170000) === 0o120000) {
      res.issues.push({ code: 'ENTRY_SYMLINK', message: 'Entry is a symbolic link.', entry: name });
      continue;
    }
    if (method !== 0 && method !== 8) {
      res.issues.push({ code: 'ENTRY_COMPRESSION', message: `Unsupported compression method ${method}.`, entry: name });
      continue;
    }
    if (csize === 0xffffffff || usize === 0xffffffff) return fatal('ZIP64_UNSUPPORTED', 'ZIP64 entries are not supported.');
    if (usize > limits.maxFileBytes) {
      res.issues.push({ code: 'ENTRY_TOO_LARGE', message: `File is ${usize} bytes; the per-file limit is ${limits.maxFileBytes}.`, entry: name });
      continue;
    }
    expanded += usize;
    if (expanded > limits.maxExpandedBytes) return fatal('EXPANDED_TOO_LARGE', `Declared expanded size exceeds ${limits.maxExpandedBytes} bytes.`);

    if (lho + 30 > cdOff || dv.getUint32(lho, true) !== SIG_LOC) {
      res.issues.push({ code: 'ENTRY_BOUNDS', message: 'Local header is missing or out of bounds.', entry: name });
      continue;
    }
    const lnlen = dv.getUint16(lho + 26, true);
    const lxlen = dv.getUint16(lho + 28, true);
    const start = lho + 30 + lnlen + lxlen;
    const end = start + csize;
    if (end > cdOff) {
      res.issues.push({ code: 'ENTRY_BOUNDS', message: 'Entry data runs past the central directory.', entry: name });
      continue;
    }
    if (seenRanges.some(([a, b]) => start < b && end > a)) {
      res.issues.push({ code: 'ENTRY_BOUNDS', message: 'Entry data overlaps another entry.', entry: name });
      continue;
    }
    seenRanges.push([start, end]);

    const raw = zip.subarray(start, end);
    let bytes: Uint8Array;
    try {
      bytes = method === 0 ? raw : inflateLimited(raw, Math.min(limits.maxFileBytes, usize));
    } catch (e) {
      const msg = e instanceof LimitError ? 'Entry expands beyond its declared size (possible decompression bomb).' : 'Entry data is corrupt.';
      res.issues.push({ code: e instanceof LimitError ? 'ENTRY_TOO_LARGE' : 'ENTRY_CORRUPT', message: msg, entry: name });
      continue;
    }
    if (bytes.length !== usize) {
      res.issues.push({ code: 'ENTRY_SIZE_MISMATCH', message: 'Entry size differs from its declared size.', entry: name });
      continue;
    }
    if (crc32(bytes) !== crc) {
      res.issues.push({ code: 'ENTRY_CRC', message: 'Entry checksum (CRC-32) does not match.', entry: name });
      continue;
    }
    res.entries.push({ name, bytes });
    if (res.entries.length > limits.maxFiles) {
      return fatal('TOO_MANY_ENTRIES', `More than ${limits.maxFiles} files.`);
    }
  }
  return res;
}
