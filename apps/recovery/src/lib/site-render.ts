// Builds the sandboxed document for the VERIFIED bytes of a release. Runs in the recovery portal (trusted code) and only
// ever parses untrusted HTML with DOMParser, which does not execute scripts. Output goes into an iframe with
// sandbox="allow-scripts" (no allow-same-origin => opaque origin: no cookies, storage, parent DOM or portal APIs) plus a
// restrictive CSP. Resources come from blob: URLs created from the already-verified bytes: nothing is fetched.

export interface SiteFile {
  path: string;
  bytes: Uint8Array;
  contentType: string;
}
export interface RenderResult {
  html: string;
  blocked: string[];
  blobUrls: string[];
}

export const SANDBOX = 'allow-scripts';
/** CSP injected into every framed document. Network is fully closed: connect-src 'none'. */
export const FRAME_CSP =
  "default-src 'none'; script-src data: blob: 'unsafe-inline'; style-src data: blob: 'unsafe-inline'; img-src blob: data:; font-src blob: data:; media-src blob: data:; connect-src 'none'; frame-src 'none'; object-src 'none'; form-action 'none'; base-uri 'none'";

const urlRe = /url\(\s*(['"]?)([^'")]+)\1\s*\)/g;
const importRe = /(@import\s+)(?:url\(\s*)?(['"])([^'"]+)\2(\s*\))?/g;

const isExternal = (u: string) => /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(u) && !/^(?:blob:|data:)/i.test(u);

export function resolvePath(from: string, ref: string): string | null {
  if (ref === '' || ref.startsWith('#')) return null;
  let r = ref.split('#')[0]!.split('?')[0]!;
  if (r === '') return null;
  try {
    r = decodeURIComponent(r);
  } catch {
    return null;
  }
  const base = r.startsWith('/') ? [] : from.split('/').slice(0, -1);
  const out = [...base];
  for (const seg of r.replace(/^\/+/, '').split('/')) {
    if (seg === '' || seg === '.') continue;
    if (seg === '..') {
      if (!out.length) return null;
      out.pop();
    } else out.push(seg);
  }
  return out.join('/').normalize('NFC');
}

export function createRenderer(files: SiteFile[]) {
  const byPath = new Map(files.map((f) => [f.path, f]));
  const blobCache = new Map<string, string>();
  const blocked = new Set<string>();

  // Subresources are embedded as data: URLs. Blob URLs created by the portal are unreliable to load from an opaque-origin
  // sandbox (storage partitioning, CORS for modules), and data: URLs need no fetch at all.
  const b64 = (bytes: Uint8Array): string => {
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(s);
  };
  const blobFor = (path: string, bytesOverride?: Uint8Array, type?: string): string => {
    const key = path + (bytesOverride ? '#rewritten' : '');
    const hit = blobCache.get(key);
    if (hit) return hit;
    const f = byPath.get(path)!;
    const mime = (type ?? f.contentType).replace(/\s+/g, '');
    const u = `data:${mime};base64,${b64(bytesOverride ?? f.bytes)}`;
    blobCache.set(key, u);
    return u;
  };

  function rewriteCss(css: string, fromPath: string, depth = 0): string {
    let out = css.replace(importRe, (m, pre: string, q: string, ref: string) => {
      const p = isExternal(ref) ? null : resolvePath(fromPath, ref);
      if (p && byPath.has(p) && depth < 4) return `${pre}${q}${blobFor(p, new TextEncoder().encode(rewriteCss(new TextDecoder().decode(byPath.get(p)!.bytes), p, depth + 1)), 'text/css')}${q}`;
      if (isExternal(ref)) blocked.add(ref);
      return m;
    });
    out = out.replace(urlRe, (m, _q: string, ref: string) => {
      if (/^(?:data:|blob:|#)/i.test(ref)) return m;
      if (isExternal(ref)) {
        blocked.add(ref);
        return 'url("")';
      }
      const p = resolvePath(fromPath, ref);
      return p && byPath.has(p) ? `url("${blobFor(p)}")` : m;
    });
    return out;
  }

  function rewriteJs(js: string, fromPath: string, depth = 0): string {
    // best-effort: relative ES module specifiers that point at verified release files
    return js.replace(/(\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(['"])(\.{0,2}\/[^'"]+)\2/g, (m, pre: string, q: string, ref: string) => {
      const p = resolvePath(fromPath, ref);
      if (!p || !byPath.has(p) || depth > 3) return m;
      return `${pre}${q}${blobFor(p, new TextEncoder().encode(rewriteJs(new TextDecoder().decode(byPath.get(p)!.bytes), p, depth + 1)), 'text/javascript')}${q}`;
    });
  }

  function mapUrl(attrValue: string, fromPath: string): string | null {
    if (isExternal(attrValue)) {
      blocked.add(attrValue);
      return '';
    }
    if (/^(?:data:|blob:|#|mailto:|javascript:)/i.test(attrValue)) return null;
    const p = resolvePath(fromPath, attrValue);
    return p && byPath.has(p) ? blobFor(p) : null;
  }

  /**
   * Finds the page a link means the way a static host would: an exact file, then the directory's index.html, then a .html
   * sibling. "/" and "/guide/" therefore open index.html and guide/index.html (audit 2026-12-01, finding 12).
   */
  function pageFor(p: string): string | null {
    for (const c of [p, p ? `${p}/index.html` : 'index.html', p ? `${p}.html` : null]) if (c !== null && byPath.has(c)) return c;
    return null;
  }

  /** Rewrites every candidate of a srcset to the verified bytes; external candidates are dropped and reported as blocked. */
  function rewriteSrcset(value: string, fromPath: string): string {
    const out: string[] = [];
    for (const part of value.split(/,(?=\s*[^\s,]+(?:\s+[\d.]+[wx])?\s*(?:,|$))/)) {
      const m = /^\s*(\S+)(\s+.+)?\s*$/.exec(part);
      if (!m) continue;
      const [, url, descriptor = ''] = m;
      if (/^(?:data:|blob:)/i.test(url!)) {
        out.push(url! + descriptor);
        continue;
      }
      if (isExternal(url!)) {
        blocked.add(url!);
        continue;
      }
      const p = resolvePath(fromPath, url!);
      if (p && byPath.has(p)) out.push(blobFor(p) + descriptor);
    }
    return out.join(', ');
  }

  function render(pagePath: string): { html: string } | null {
    const f = byPath.get(pagePath);
    if (!f) return null;
    const doc = new DOMParser().parseFromString(new TextDecoder().decode(f.bytes), 'text/html');
    doc.querySelectorAll('meta[http-equiv], base, iframe, frame, object, embed, form[action]').forEach((el) => {
      if (el.tagName === 'META' && !/refresh|content-security-policy/i.test(el.getAttribute('http-equiv') ?? '')) return;
      el.remove();
    });
    doc.querySelectorAll('[src],[href],[poster],[data]').forEach((el) => {
      for (const attr of ['src', 'poster', 'data']) {
        const v = el.getAttribute(attr);
        if (v == null) continue;
        if (el.tagName === 'SCRIPT' && attr === 'src') {
          if (isExternal(v)) {
            blocked.add(v);
            el.removeAttribute('src');
            continue;
          }
          const p = resolvePath(pagePath, v);
          if (p && byPath.has(p)) {
            const code = rewriteJs(new TextDecoder().decode(byPath.get(p)!.bytes), p);
            if ((el.getAttribute('type') ?? '').toLowerCase() === 'module') el.setAttribute('src', blobFor(p, new TextEncoder().encode(code), 'text/javascript'));
            else {
              el.removeAttribute('src');
              el.textContent = code.replace(/<\/(script)/gi, '<\\/$1');
            }
          }
          continue;
        }
        const m = mapUrl(v, pagePath);
        if (m !== null) el.setAttribute(attr, m);
      }
      const href = el.getAttribute('href');
      if (href != null) {
        if (el.tagName === 'A' || el.tagName === 'AREA') {
          if (isExternal(href)) {
            el.setAttribute('data-fb-ext', href);
            el.setAttribute('href', '#');
            blocked.add(href);
          } else if (/^javascript:/i.test(href)) el.setAttribute('href', '#');
          else if (!href.startsWith('#') && !/^mailto:/i.test(href)) {
            const p = resolvePath(pagePath, href.startsWith('/') && href.split(/[?#]/)[0] === '/' ? '/index.html' : href);
            const page = p === null ? null : pageFor(p);
            if (page) el.setAttribute('data-fb-path', page);
            el.setAttribute('href', '#');
          }
        } else if (el.tagName === 'LINK') {
          const rel = (el.getAttribute('rel') ?? '').toLowerCase();
          if (isExternal(href)) {
            blocked.add(href);
            el.remove();
            return;
          }
          const p = resolvePath(pagePath, href);
          if (p && byPath.has(p)) {
            if (rel.includes('stylesheet')) {
              const st = doc.createElement('style');
              st.textContent = rewriteCss(new TextDecoder().decode(byPath.get(p)!.bytes), p);
              el.replaceWith(st);
            } else el.setAttribute('href', blobFor(p));
          }
        }
      }
    });
    doc.querySelectorAll('[srcset],[imagesrcset]').forEach((el) => {
      for (const attr of ['srcset', 'imagesrcset']) {
        const v = el.getAttribute(attr);
        if (v != null) el.setAttribute(attr, rewriteSrcset(v, pagePath));
      }
    });
    doc.querySelectorAll('script:not([src])').forEach((el) => {
      el.textContent = rewriteJs(el.textContent ?? '', pagePath);
    });
    doc.querySelectorAll('style').forEach((el) => {
      el.textContent = rewriteCss(el.textContent ?? '', pagePath);
    });
    doc.querySelectorAll('[style]').forEach((el) => {
      el.setAttribute('style', rewriteCss(el.getAttribute('style') ?? '', pagePath));
    });

    const meta = doc.createElement('meta');
    meta.setAttribute('http-equiv', 'Content-Security-Policy');
    meta.setAttribute('content', FRAME_CSP);
    const head = doc.head ?? doc.documentElement.insertBefore(doc.createElement('head'), doc.body);
    head.insertBefore(meta, head.firstChild);
    const shim = doc.createElement('script');
    shim.textContent = SHIM;
    head.insertBefore(shim, meta.nextSibling);
    return { html: '<!doctype html>\n' + doc.documentElement.outerHTML };
  }

  /** Files that cannot be a page (images, text, json...) are navigated to directly as blob URLs. */
  const navBlobs: string[] = [];
  const urlFor = (path: string) => {
    const f = byPath.get(path);
    if (!f) return null;
    const u = URL.createObjectURL(new Blob([new Uint8Array(f.bytes)], { type: f.contentType }));
    navBlobs.push(u);
    return u;
  };
  return {
    render,
    urlFor,
    blocked: () => [...blocked],
    has: (p: string) => byPath.has(p),
    revoke: () => {
      for (const u of navBlobs) URL.revokeObjectURL(u);
      navBlobs.length = 0;
      blobCache.clear();
    },
  };
}

/** Inline controller injected into the framed page. It can only post messages to the portal; it has no other privileges. */
const SHIM = `(function(){document.addEventListener('click',function(e){var a=e.target&&e.target.closest&&e.target.closest('a');if(!a)return;var p=a.getAttribute('data-fb-path'),x=a.getAttribute('data-fb-ext');if(p){e.preventDefault();parent.postMessage({fb:'nav',path:p},'*');}else if(x){e.preventDefault();parent.postMessage({fb:'ext',url:x},'*');}else if(a.getAttribute('href')==='#'){e.preventDefault();}},true);})();`;
