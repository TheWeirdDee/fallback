import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { zipSync } from 'fflate';

const SITE = resolve(process.cwd(), 'tests/fixtures/sites/harbor-demo');
const walk = (d: string): string[] =>
  readdirSync(d).flatMap((n) => {
    const f = join(d, n);
    return statSync(f).isDirectory() ? walk(f) : [f];
  });

export function siteFiles(): Record<string, Uint8Array> {
  return Object.fromEntries(walk(SITE).map((f) => [relative(SITE, f).split(sep).join('/'), new Uint8Array(readFileSync(f))]));
}

export const validZip = (): Buffer => Buffer.from(zipSync(siteFiles()));

/** A second, different but harmless release (v1.1.0): the index page changes. */
export function validZipV2(): Buffer {
  const files = siteFiles();
  const html = new TextDecoder().decode(files['index.html']).replace('v1.0.0', 'v1.1.0').replace('demo release', 'demo release (second)');
  files['index.html'] = new TextEncoder().encode(html);
  return Buffer.from(zipSync(files));
}

/** Hostile / invalid bundle: traversal path, .env, wrong type, secret-looking content, no usable entry point. */
export function invalidZip(): Buffer {
  const enc = new TextEncoder();
  return Buffer.from(
    zipSync({
      'about.html': enc.encode('<h1>no index</h1>'),
      '../escape.js': enc.encode('x'),
      '.env': enc.encode('A=1'),
      'server.php': enc.encode('<?php ?>'),
      'keys.js': enc.encode('const privateKey = "0x' + 'ab'.repeat(32) + '";'),
    }),
  );
}
