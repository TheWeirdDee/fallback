import { describe, expect, it } from 'vitest';
import { aggregatePublication, classifyTransaction, DEFAULT_POLICY, type TxObservation } from '../src/lifecycle.ts';
import { chainConfig, chainConfigFromEnv } from '../src/config.ts';
import { parseXLayerName } from '../src/container.ts';
import { classifyReadError } from '../src/errors.ts';

const pol = { minConfirmations: 3 };
const receipt = (status: 'success' | 'reverted' = 'success', n = 100n) => ({ status, blockNumber: n, blockHash: '0xaaa' });
const obs = (o: Partial<TxObservation>): TxObservation => ({ known: true, receipt: null, headBlock: 100n, canonicalHashAtReceiptBlock: null, ...o });

describe('classifyTransaction', () => {
  it('known but unmined => pending (not published)', () => expect(classifyTransaction(obs({}), pol).phase).toBe('pending'));
  it('unknown to the node => unknown (not published)', () => expect(classifyTransaction(obs({ known: false }), pol).phase).toBe('unknown'));
  it('rpc failure => unknown, never confirmed', () => expect(classifyTransaction(obs({ rpcError: 'timeout' }), pol).phase).toBe('unknown'));
  it('reverted receipt => reverted', () => expect(classifyTransaction(obs({ receipt: receipt('reverted') }), pol).phase).toBe('reverted'));
  it('success but too few confirmations => included', () => {
    const s = classifyTransaction(obs({ receipt: receipt('success', 99n), headBlock: 100n }), pol);
    expect(s).toMatchObject({ phase: 'included', confirmations: 2 });
  });
  it('success with enough confirmations => confirmed', () =>
    expect(classifyTransaction(obs({ receipt: receipt('success', 98n), headBlock: 100n }), pol)).toMatchObject({ phase: 'confirmed', confirmations: 3 }));
  it('block hash changed => reorged, not confirmed', () => expect(classifyTransaction(obs({ receipt: receipt('success', 90n), canonicalHashAtReceiptBlock: '0xbbb' }), pol).phase).toBe('reorged'));
  it('default policies exist per environment', () => {
    expect(DEFAULT_POLICY.mainnet.minConfirmations).toBeGreaterThan(DEFAULT_POLICY.fork.minConfirmations);
  });
});

describe('aggregatePublication', () => {
  it('only all-confirmed counts as confirmed, and still demands verification', () => {
    expect(aggregatePublication(['confirmed', 'confirmed'], 2)).toMatchObject({ phase: 'confirmed' });
    expect(aggregatePublication(['confirmed', 'confirmed'], 2).detail).toMatch(/verification is still required/i);
    expect(aggregatePublication(['confirmed'], 2).phase).toBe('pending');
    expect(aggregatePublication(['confirmed', 'included'], 2).phase).toBe('pending');
    expect(aggregatePublication(['confirmed', 'reverted'], 2).phase).toBe('failed');
    expect(aggregatePublication(['reorged'], 1).phase).toBe('failed');
    expect(aggregatePublication(['confirmed', 'unknown'], 2).phase).toBe('unknown');
    expect(aggregatePublication([], 3).phase).toBe('not_started');
  });
});

describe('chain config', () => {
  it('mainnet uses X Layer chain 196 and the pinned (not BNB) contracts', () => {
    const c = chainConfig('mainnet');
    expect(c.chainId).toBe(196);
    expect(c.registry).toBe('0xd6efb7adcc9c83dc4924ad56f6a8e4e969b9adb6');
    expect(c.registry).not.toBe('0xd006ffdd5ae313b17729621a00999cd3c71ce5e6'); // BNB SiteRegistry from SPEC v0.2
    expect(c.expectedImpl[c.registry]).toEqual(['0xa85c4143d1d4a77f54b8e4ecc9e6d1418afea45f']);
    expect(c.expectedImpl[c.binding]).toEqual(['0x5ebf29b80789e548907c707530c3c7607c4347df']);
    expect(c.rpcs.every((u) => u.startsWith('https://'))).toBe(true);
  });
  it('refuses a mainnet environment pointed at localhost', () => {
    expect(() => chainConfigFromEnv({ FALLBACK_CHAIN_ENV: 'mainnet', FALLBACK_RPC_URLS: 'http://127.0.0.1:8545,http://localhost:8545' })).toThrow(/localhost/);
    expect(() => chainConfigFromEnv({ FALLBACK_CHAIN_ENV: 'weird' })).toThrow();
  });
  it('fork is labelled as a test environment', () => expect(chainConfig('fork').name).toMatch(/test only/));
});

describe('X Layer names', () => {
  it('parses circuit names', () => {
    expect(parseXLayerName('27.2.2.tape')).toEqual({ tokenId: 27n, cpuNumber: 2n });
    expect(parseXLayerName('1.2.0')).toEqual({ tokenId: 1n, cpuNumber: 0n });
    for (const bad of ['4246.0.tape', '0.2.1.tape', '01.2.1.tape', '1.3.1.tape', 'x', '']) expect(parseXLayerName(bad)).toBeNull();
  });
});

describe('classifyReadError', () => {
  const k = (en: string) => ({ code: 'rpc', messages: { en } });
  it('maps kernel RPC errors to precise reasons', () => {
    expect(classifyReadError(k('Nodes returned different results; rejected (a node may be lying or out of sync)'))).toMatchObject({ result: 'INCONCLUSIVE', reason: 'RPC_DISAGREEMENT' });
    expect(classifyReadError(k('Not enough nodes: 2 nodes must agree'))).toMatchObject({ result: 'UNREACHABLE', reason: 'RPC_UNAVAILABLE' });
    expect(classifyReadError(k('A node reported a block 900 blocks behind the others'))).toMatchObject({ reason: 'STALE_PIN' });
  });
  it('unknown errors are inconclusive, never success', () => expect(classifyReadError(new Error('boom'))).toMatchObject({ result: 'INCONCLUSIVE', reason: 'UNKNOWN' }));
});
