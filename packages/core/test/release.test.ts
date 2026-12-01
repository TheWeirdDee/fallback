import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { privateKeyToAccount, generatePrivateKey } from 'viem/accounts';
import { validateFiles } from '../src/validate.ts';
import { buildManifest, manifestDigest, manifestCanonicalBytes, releaseDigest, normalizeIdentity, expectedOnchainPaths, MANIFEST_PATH } from '../src/manifest.ts';
import { compareToManifest, type Observation, type ObservedFile } from '../src/compare.ts';
import { approvalBlockers, nextState, TransitionError, allowedEvents, type ReleaseState, type VerificationFacts, type ReleaseFacts } from '../src/state.ts';
import { approvalMessage, newNonce, verifyApproval, type ApprovalClaim } from '../src/approval.ts';
import { buildRecoveryUrl, decodeRecoveryPayload, encodeRecoveryPayload, messageFromPayload, type RecoveryPayload } from '../src/recovery-link.ts';
import { statusFor, LIMITATIONS, BANNED_COPY, CHECKING_STATUS } from '../src/status.ts';
import { text } from './helpers.ts';

async function sampleManifest(order: 'a' | 'b' = 'a') {
  const files = [
    { path: 'index.html', bytes: text('<h1>hi</h1>') },
    { path: 'assets/app.js', bytes: text('console.log(1)') },
    { path: 'one.txt', bytes: text('x') },
    { path: 'logo.png', bytes: Uint8Array.from({ length: 300 }, (_, i) => i & 255) },
  ];
  if (order === 'b') files.reverse();
  const report = await validateFiles(files);
  return buildManifest({ report, chainId: 196, appVersion: '1.0.0', sourceCommit: 'abcdef1' });
}

describe('manifest determinism', () => {
  it('same build => same digest regardless of input order', async () => {
    const a = await sampleManifest('a'),
      b = await sampleManifest('b');
    expect(await manifestDigest(a)).toBe(await manifestDigest(b));
    expect(a.files.map((x) => x.path)).toEqual(['assets/app.js', 'index.html', 'logo.png', 'one.txt']);
  });
  it('canonical bytes equal an independently constructed string (pinned format)', async () => {
    const m = await sampleManifest();
    const h = (b: Uint8Array) => '0x' + createHash('sha256').update(b).digest('hex');
    const logo = Uint8Array.from({ length: 300 }, (_, i) => i & 255);
    const expected =
      '{"appVersion":"1.0.0","chainId":196,"entryPath":"index.html","fallbackPath":"index.html","files":[' +
      `{"contentType":"text/javascript; charset=utf-8","path":"assets/app.js","sha256":"${h(text('console.log(1)'))}","size":14},` +
      `{"contentType":"text/html; charset=utf-8","path":"index.html","sha256":"${h(text('<h1>hi</h1>'))}","size":11},` +
      `{"contentType":"image/png","path":"logo.png","sha256":"${h(logo)}","size":300},` +
      `{"contentType":"text/plain; charset=utf-8","path":"one.txt","sha256":"${h(text('x'))}","size":1}` +
      '],"schema":"fallback.manifest/1","sourceCommit":"abcdef1"}';
    expect(new TextDecoder().decode(manifestCanonicalBytes(m))).toBe(expected);
    expect(await manifestDigest(m)).toBe('sha256:' + createHash('sha256').update(expected).digest('hex'));
  });
  it('digest changes when any byte, version, or commit changes', async () => {
    const m = await sampleManifest();
    const d = await manifestDigest(m);
    expect(await manifestDigest({ ...m, appVersion: '1.0.1' })).not.toBe(d);
    expect(await manifestDigest({ ...m, sourceCommit: null })).not.toBe(d);
    expect(await manifestDigest({ ...m, files: m.files.map((f, i) => (i === 0 ? { ...f, sha256: '0x' + '1'.repeat(64) } : f)) })).not.toBe(d);
  });
  it('rejects bad versions, reserved namespace, failed validation', async () => {
    const report = await validateFiles([{ path: 'index.html', bytes: text('x') }]);
    expect(() => buildManifest({ report, chainId: 196, appVersion: 'bad version!' })).toThrow();
    const bad = await validateFiles([{ path: 'a.txt', bytes: text('x') }]);
    expect(() => buildManifest({ report: bad, chainId: 196, appVersion: '1' })).toThrow();
    const reserved = await validateFiles([
      { path: 'index.html', bytes: text('x') },
      { path: '.fallback/x.json', bytes: text('{}') },
    ]);
    expect(() => buildManifest({ report: reserved, chainId: 196, appVersion: '1' })).toThrow(/reserved/);
  });
  it('lists the manifest document among expected on-chain paths', async () => {
    expect(expectedOnchainPaths(await sampleManifest())).toContain(MANIFEST_PATH);
  });
});

describe('release identity', () => {
  const base = {
    chainId: 196,
    registry: '0xd6efb7adcc9c83dc4924ad56f6a8e4e969b9adb6',
    container: '0x7783992D51E8b7588683633AC463a5591BF51208',
    circuits: '0xE0EF4FffD869cBD24b2F83E6d2d83109937E05ff',
    tokenId: '27',
    manifestDigest: 'sha256:' + 'a'.repeat(64),
  };
  it('is case-insensitive for addresses and stable', async () => {
    const a = await releaseDigest(base);
    const b = await releaseDigest({ ...base, container: base.container.toLowerCase() });
    expect(a).toEqual(b);
    expect(a.releaseId).toMatch(/^rel_[0-9a-f]{24}$/);
  });
  it('changes with every identity component', async () => {
    const a = (await releaseDigest(base)).digest;
    for (const change of [
      { chainId: 8453 },
      { registry: '0x' + '1'.repeat(40) },
      { container: '0x' + '2'.repeat(40) },
      { circuits: '0x' + '3'.repeat(40) },
      { tokenId: '28' },
      { manifestDigest: 'sha256:' + 'b'.repeat(64) },
    ]) {
      expect((await releaseDigest({ ...base, ...change })).digest).not.toBe(a);
    }
  });
  it('rejects malformed identity', () => {
    expect(() => normalizeIdentity({ ...base, tokenId: '0' })).toThrow();
    expect(() => normalizeIdentity({ ...base, container: '0x12' })).toThrow();
    expect(() => normalizeIdentity({ ...base, manifestDigest: 'sha256:xyz' })).toThrow();
  });
});

describe('compareToManifest', () => {
  async function setup() {
    const m = await sampleManifest();
    const obsFiles: ObservedFile[] = [
      ...m.files.map((f) => ({
        path: f.path,
        declaredSize: f.size,
        declaredSha256: f.sha256,
        chunkCount: 1,
        read: { size: f.size, sha256: f.sha256.slice(2) === '' ? '' : f.sha256 },
        readStatus: 'ok' as const,
      })),
      { path: MANIFEST_PATH, declaredSize: 10, declaredSha256: '0x' + '9'.repeat(64), chunkCount: 1, read: { size: 10, sha256: '0x' + '9'.repeat(64) }, readStatus: 'ok' as const },
    ];
    const obs: Observation = { listedPaths: obsFiles.map((o) => o.path), files: obsFiles, truncated: false };
    return { m, obs };
  }
  const mutate = (o: Observation, path: string, fn: (f: ObservedFile) => void): Observation => {
    const c = structuredClone(o);
    fn(c.files.find((x) => x.path === path)!);
    return c;
  };

  it('MATCH only when every file matches and nothing extra exists', async () => {
    const { m, obs } = await setup();
    const r = compareToManifest(m, obs);
    expect(r.verdict).toBe('MATCH');
    expect(r.verifiedFiles).toBe(4);
  });
  it('hash mismatch => DIFFERENT, never MATCH', async () => {
    const { m, obs } = await setup();
    const r = compareToManifest(
      m,
      mutate(obs, 'index.html', (f) => {
        f.read!.sha256 = '0x' + 'f'.repeat(64);
        f.declaredSha256 = '0x' + 'f'.repeat(64);
      }),
    );
    expect(r.verdict).toBe('DIFFERENT');
    expect(r.files.find((x) => x.path === 'index.html')!.verdict).toBe('HASH_MISMATCH');
  });
  it('size mismatch => DIFFERENT', async () => {
    const { m, obs } = await setup();
    expect(
      compareToManifest(
        m,
        mutate(obs, 'logo.png', (f) => {
          f.read!.size = 299;
          f.declaredSize = 299;
        }),
      ).verdict,
    ).toBe('DIFFERENT');
  });
  it('missing file => PARTIAL (cannot tell unfinished upload from removal) and never MATCH', async () => {
    const { m, obs } = await setup();
    const o = structuredClone(obs);
    o.files = o.files.filter((f) => f.path !== 'assets/app.js');
    o.listedPaths = o.listedPaths.filter((p) => p !== 'assets/app.js');
    const r = compareToManifest(m, o);
    expect(r.verdict).toBe('PARTIAL');
    expect(r.files.find((x) => x.path === 'assets/app.js')!.verdict).toBe('MISSING');
  });
  it('incomplete chunks => PARTIAL', async () => {
    const { m, obs } = await setup();
    expect(
      compareToManifest(
        m,
        mutate(obs, 'logo.png', (f) => {
          f.readStatus = 'incomplete';
        }),
      ).verdict,
    ).toBe('PARTIAL');
  });
  it('unexpected extra file on chain => DIFFERENT', async () => {
    const { m, obs } = await setup();
    const o = structuredClone(obs);
    o.listedPaths.push('evil.js');
    const r = compareToManifest(m, o);
    expect(r.verdict).toBe('DIFFERENT');
    expect(r.files.find((x) => x.path === 'evil.js')!.verdict).toBe('UNEXPECTED');
  });
  it('publisher declared no hash => not verifiable => DIFFERENT', async () => {
    const { m, obs } = await setup();
    expect(
      compareToManifest(
        m,
        mutate(obs, 'index.html', (f) => {
          f.declaredSha256 = '0x' + '0'.repeat(64);
          f.readStatus = 'no-hash';
        }),
      ).verdict,
    ).toBe('DIFFERENT');
  });
  it('truncated listing can never be MATCH', async () => {
    const { m, obs } = await setup();
    expect(compareToManifest(m, { ...obs, truncated: true }).verdict).toBe('PARTIAL');
  });
  it('unreadable file => PARTIAL', async () => {
    const { m, obs } = await setup();
    expect(
      compareToManifest(
        m,
        mutate(obs, 'index.html', (f) => {
          f.read = null;
          f.readStatus = 'error';
        }),
      ).verdict,
    ).toBe('PARTIAL');
  });
});

describe('release state machine', () => {
  const happy: Array<[ReleaseState, Parameters<typeof nextState>[1], ReleaseState]> = [
    ['DRAFT', 'START_VALIDATION', 'VALIDATING'],
    ['VALIDATING', 'VALIDATION_PASSED', 'VALIDATED'],
    ['VALIDATED', 'PREPARE_PUBLICATION', 'AWAITING_PUBLICATION'],
    ['AWAITING_PUBLICATION', 'PUBLISH_SUBMITTED', 'PUBLISHING'],
    ['PUBLISHING', 'PUBLISH_CONFIRMED', 'PUBLISHED_UNVERIFIED'],
    ['PUBLISHED_UNVERIFIED', 'VERIFY_STARTED', 'VERIFYING'],
    ['VERIFYING', 'VERIFY_MATCH', 'VERIFIED_READY'],
    ['VERIFIED_READY', 'APPROVE', 'APPROVED_CURRENT'],
    ['APPROVED_CURRENT', 'SUPERSEDE', 'SUPERSEDED'],
  ];
  it.each(happy)('%s --%s--> %s', (from, ev, to) => expect(nextState(from, ev)).toBe(to));

  it('cannot approve before independent verification (every non-VERIFIED_READY state)', () => {
    const states: ReleaseState[] = [
      'DRAFT',
      'VALIDATING',
      'VALIDATED',
      'AWAITING_PUBLICATION',
      'PUBLISHING',
      'PUBLISHED_UNVERIFIED',
      'VERIFYING',
      'VERIFICATION_FAILED',
      'VERIFICATION_INCONCLUSIVE',
      'PUBLICATION_FAILED',
      'SUPERSEDED',
    ];
    for (const s of states) expect(() => nextState(s, 'APPROVE')).toThrow(TransitionError);
  });
  it('a pending/submitted publication is not a published release', () => {
    expect(() => nextState('PUBLISHING', 'VERIFY_STARTED')).toThrow();
    expect(() => nextState('AWAITING_PUBLICATION', 'PUBLISH_CONFIRMED')).toThrow();
  });
  it('mismatch and partial results lead to failed states that cannot be approved', () => {
    expect(nextState('VERIFYING', 'VERIFY_DIFFERENT')).toBe('VERIFICATION_FAILED');
    expect(nextState('VERIFYING', 'VERIFY_PARTIAL')).toBe('VERIFICATION_FAILED');
    expect(nextState('VERIFYING', 'VERIFY_INCONCLUSIVE')).toBe('VERIFICATION_INCONCLUSIVE');
    expect(() => nextState('VERIFICATION_FAILED', 'APPROVE')).toThrow();
    expect(allowedEvents('VERIFICATION_FAILED')).toEqual(['VERIFY_STARTED']);
  });
  it('failures are recoverable where sensible, history is never rewritten', () => {
    expect(nextState('PUBLICATION_FAILED', 'RETRY_PUBLICATION')).toBe('AWAITING_PUBLICATION');
    expect(allowedEvents('SUPERSEDED')).toEqual([]);
    expect(() => nextState('SUPERSEDED', 'APPROVE')).toThrow();
  });
  it('supersession failure keeps the old release current-capable', () => {
    expect(nextState('APPROVED_CURRENT', 'SUPERSEDE_FAILED')).toBe('SUPERSESSION_FAILED');
    expect(nextState('SUPERSESSION_FAILED', 'RETRY_SUPERSESSION')).toBe('APPROVED_CURRENT');
  });

  describe('approval guard', () => {
    const rel: ReleaseFacts = {
      state: 'VERIFIED_READY',
      manifestDigest: 'sha256:' + 'a'.repeat(64),
      container: '0x' + '1'.repeat(40),
      chainId: 196,
      registry: '0x' + '2'.repeat(40),
      environment: 'fork',
    };
    const now = 1_000_000_000;
    const ver: VerificationFacts = {
      verdict: 'MATCH',
      checkedManifestDigest: rel.manifestDigest,
      checkedContainer: rel.container,
      checkedChainId: 196,
      checkedRegistry: rel.registry,
      completedAt: now - 1000,
      independent: true,
      environment: 'fork',
    };
    it('allows a fresh matching independent run', () => expect(approvalBlockers(rel, ver, now)).toEqual([]));
    it('blocks without a run, with non-MATCH, non-independent, stale, or mismatched identity', () => {
      expect(approvalBlockers(rel, null, now)).not.toEqual([]);
      expect(approvalBlockers(rel, { ...ver, verdict: 'DIFFERENT' }, now)).not.toEqual([]);
      expect(approvalBlockers(rel, { ...ver, verdict: 'INCONCLUSIVE' }, now)).not.toEqual([]);
      expect(approvalBlockers(rel, { ...ver, independent: false }, now)).not.toEqual([]);
      expect(approvalBlockers(rel, { ...ver, completedAt: now - 31 * 60_000 }, now)).not.toEqual([]);
      expect(approvalBlockers(rel, { ...ver, checkedManifestDigest: 'sha256:' + 'b'.repeat(64) }, now)).not.toEqual([]);
      expect(approvalBlockers(rel, { ...ver, checkedContainer: '0x' + '9'.repeat(40) }, now)).not.toEqual([]);
      expect(approvalBlockers(rel, { ...ver, checkedChainId: 1 }, now)).not.toEqual([]);
      expect(approvalBlockers(rel, { ...ver, checkedRegistry: '0x' + '8'.repeat(40) }, now)).not.toEqual([]);
      expect(approvalBlockers(rel, { ...ver, environment: 'mainnet' }, now)).not.toEqual([]);
      expect(approvalBlockers({ ...rel, state: 'PUBLISHED_UNVERIFIED' }, ver, now)).not.toEqual([]);
    });
  });
});

describe('approval signature binding', () => {
  const key = generatePrivateKey();
  const acct = privateKeyToAccount(key);
  const claim = (): ApprovalClaim => ({
    releaseId: 'rel_' + 'a'.repeat(24),
    manifestDigest: 'sha256:' + 'b'.repeat(64),
    chainId: 196,
    registry: '0xd6efb7adcc9c83dc4924ad56f6a8e4e969b9adb6',
    container: '0x7783992D51E8b7588683633AC463a5591BF51208',
    circuits: '0xE0EF4FffD869cBD24b2F83E6d2d83109937E05ff',
    tokenId: '27',
    version: '1.0.0',
    nonce: newNonce(),
    issuedAt: new Date().toISOString(),
  });

  it('verifies a correct signature from the configured approver', async () => {
    const c = claim();
    const sig = await acct.signMessage({ message: approvalMessage(c) });
    const r = await verifyApproval(c, sig, acct.address, { requireFresh: true });
    expect(r.ok).toBe(true);
  });
  it('rejects a different signer', async () => {
    const c = claim();
    const other = privateKeyToAccount(generatePrivateKey());
    const sig = await other.signMessage({ message: approvalMessage(c) });
    const r = await verifyApproval(c, sig, acct.address);
    expect(r).toMatchObject({ ok: false, reason: 'WRONG_SIGNER' });
  });
  it.each([
    ['manifestDigest', 'sha256:' + 'c'.repeat(64)],
    ['chainId', 1],
    ['registry', '0x' + '1'.repeat(40)],
    ['container', '0x' + '2'.repeat(40)],
    ['circuits', '0x' + '3'.repeat(40)],
    ['tokenId', '28'],
    ['releaseId', 'rel_' + 'd'.repeat(24)],
    ['version', '2.0.0'],
    ['nonce', 'f'.repeat(32)],
  ] as const)('binds %s: changing it invalidates the signature (no replay across releases/identities)', async (field, value) => {
    const c = claim();
    const sig = await acct.signMessage({ message: approvalMessage(c) });
    const r = await verifyApproval({ ...c, [field]: value } as ApprovalClaim, sig, acct.address);
    expect(r.ok).toBe(false);
  });
  it('enforces freshness at submission and rejects future dates', async () => {
    const old = { ...claim(), issuedAt: new Date(Date.now() - 20 * 60_000).toISOString() };
    const sig = await acct.signMessage({ message: approvalMessage(old) });
    expect(await verifyApproval(old, sig, acct.address, { requireFresh: true })).toMatchObject({ ok: false, reason: 'EXPIRED' });
    expect((await verifyApproval(old, sig, acct.address)).ok).toBe(true); // old recovery links stay verifiable
    const future = { ...claim(), issuedAt: new Date(Date.now() + 10 * 60_000).toISOString() };
    expect(await verifyApproval(future, await acct.signMessage({ message: approvalMessage(future) }), acct.address, { requireFresh: true })).toMatchObject({ ok: false, reason: 'FUTURE' });
  });
  it('rejects malformed claims and garbage signatures', async () => {
    expect(await verifyApproval({ ...claim(), nonce: 'xyz' }, '0x00', acct.address)).toMatchObject({ ok: false, reason: 'SHAPE' });
    expect(await verifyApproval(claim(), '0x1234', acct.address)).toMatchObject({ ok: false, reason: 'BAD_SIGNATURE' });
  });
  it('nonces are unique and well-formed', () => {
    const s = new Set(Array.from({ length: 200 }, newNonce));
    expect(s.size).toBe(200);
    expect([...s][0]).toMatch(/^[0-9a-f]{32}$/);
  });
  it('message states what approval does NOT mean', () => expect(approvalMessage(claim())).toMatch(/does not state that the code is/i));
});

describe('recovery link', () => {
  const acct = privateKeyToAccount(generatePrivateKey());
  async function payload(): Promise<RecoveryPayload> {
    const base = {
      v: 1 as const,
      env: 'fork' as const,
      chainId: 196,
      registry: '0xd6efb7adcc9c83dc4924ad56f6a8e4e969b9adb6',
      container: '0x7783992D51E8b7588683633AC463a5591BF51208',
      circuits: '0xE0EF4FffD869cBD24b2F83E6d2d83109937E05ff',
      tokenId: '27',
      name: '27.2.2.tape',
      releaseId: 'rel_' + 'a'.repeat(24),
      manifestDigest: 'sha256:' + 'b'.repeat(64),
      version: '1.0.0',
      publisher: 'Harbor Ledger (demo)',
      approver: acct.address,
      nonce: newNonce(),
      issuedAt: new Date().toISOString(),
      signature: '0x' + '00'.repeat(65),
    };
    const sig = await acct.signMessage({ message: messageFromPayload(base) });
    return { ...base, signature: sig };
  }
  it('round-trips and the signature verifies from the link alone', async () => {
    const p = await payload();
    const d = decodeRecoveryPayload(encodeRecoveryPayload(p));
    expect(d.ok && d.payload).toEqual(p);
    const url = buildRecoveryUrl('https://recovery.example/', p);
    expect(url.startsWith('https://recovery.example/r#')).toBe(true); // payload lives in the fragment: never sent to a server
  });
  it('rejects garbage, oversized, tampered', async () => {
    expect(decodeRecoveryPayload('').ok).toBe(false);
    expect(decodeRecoveryPayload('not base64 !!').ok).toBe(false);
    expect(decodeRecoveryPayload('A'.repeat(5000)).ok).toBe(false);
    expect(decodeRecoveryPayload(btoa('{"v":2}')).ok).toBe(false);
  });
});

describe('status copy', () => {
  it('only MATCH is openable; everything else fails closed', () => {
    expect(statusFor('MATCH').openable).toBe(true);
    for (const r of ['DIFFERENT', 'PARTIAL', 'UNREACHABLE', 'INCONCLUSIVE'] as const) expect(statusFor(r).openable).toBe(false);
    expect(CHECKING_STATUS.openable).toBe(false);
  });
  it('RPC disagreement is inconclusive, never green', () => {
    const s = statusFor('INCONCLUSIVE', ['RPC_DISAGREEMENT']);
    expect(s.tone).not.toBe('success');
    expect(s.label).toBe('Cannot independently confirm');
  });
  it('superseded matching release is labelled old, not current', () => {
    const s = statusFor('MATCH', [], { superseded: true });
    expect(s.label).toBe('Old release');
    expect(s.tone).toBe('warning');
  });
  it('no banned unqualified wording in any status or limitation string', () => {
    const all: string[] = [...LIMITATIONS];
    for (const res of ['MATCH', 'DIFFERENT', 'PARTIAL', 'UNREACHABLE', 'INCONCLUSIVE'] as const) {
      for (const reasons of [
        [],
        ['RPC_DISAGREEMENT'],
        ['RPC_UNAVAILABLE'],
        ['WRONG_CHAIN'],
        ['IMPLEMENTATION_CHANGED'],
        ['IDENTITY_MISMATCH'],
        ['NOT_ACTIVATED'],
        ['NOT_OPENED'],
        ['MANIFEST_UNREADABLE'],
        ['MANIFEST_DIGEST_MISMATCH'],
        ['STALE_PIN'],
        ['APPROVAL_INVALID'],
        ['PUBLISHER_NOT_RECOGNIZED'],
        ['LINK_INVALID'],
        ['ENVIRONMENT_MISMATCH'],
      ] as const) {
        const s = statusFor(res, [...reasons]);
        all.push(s.label, s.headline, s.explanation, ...s.nextSteps);
      }
    }
    const sup = statusFor('MATCH', [], { superseded: true });
    all.push(sup.label, sup.headline, sup.explanation, ...sup.nextSteps, CHECKING_STATUS.explanation);
    for (const line of all) for (const re of BANNED_COPY) expect(line, `"${line}" matches ${re}`).not.toMatch(re);
  });
  it('limitations disclose static-only, no safety claim, possibly old, no wallet', () => {
    const joined = LIMITATIONS.join(' ');
    expect(joined).toMatch(/backend/i);
    expect(joined).toMatch(/malicious/i);
    expect(joined).toMatch(/older/i);
    expect(joined).toMatch(/wallet/i);
  });
});
