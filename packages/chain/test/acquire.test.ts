import { describe, expect, it } from 'vitest';
import { encodeAbiParameters, encodeEventTopics, type Log } from 'viem';
import { circuitsAbi } from '../src/abi.ts';
import { circuitFromTapeoutLogs } from '../src/container.ts';

const CIRCUITS = '0x1111111111111111111111111111111111111111' as const;
const OTHER = '0x2222222222222222222222222222222222222222' as const;
const ME = '0x3333333333333333333333333333333333333333';
const SOMEONE = '0x4444444444444444444444444444444444444444';

const tapedOut = (address: `0x${string}`, circuitId: bigint, author: string): Log =>
  ({
    address,
    topics: encodeEventTopics({ abi: circuitsAbi, eventName: 'TapedOut', args: { circuitId, author: author as `0x${string}` } }),
    data: encodeAbiParameters([{ type: 'uint32' }, { type: 'uint32' }], [1, 0]),
    blockHash: null,
    blockNumber: null,
    logIndex: 0,
    transactionHash: null,
    transactionIndex: 0,
    removed: false,
  }) as unknown as Log;

describe('circuitFromTapeoutLogs', () => {
  it('reads the new circuit number and builds its X Layer name', () => {
    expect(circuitFromTapeoutLogs([tapedOut(CIRCUITS, 42n, ME)], CIRCUITS, ME, 2n)).toEqual({ tokenId: 42n, name: '42.2.2.tape' });
  });
  it('is case-insensitive about addresses', () => {
    expect(circuitFromTapeoutLogs([tapedOut(CIRCUITS, 7n, ME)], CIRCUITS.toUpperCase().replace('0X', '0x') as `0x${string}`, ME.toUpperCase().replace('0X', '0x'), 3n)?.name).toBe('7.2.3.tape');
  });
  it("refuses someone else's tape-out", () => {
    expect(circuitFromTapeoutLogs([tapedOut(CIRCUITS, 42n, SOMEONE)], CIRCUITS, ME, 2n)).toBeNull();
  });
  it('refuses an identical event emitted by a different contract', () => {
    expect(circuitFromTapeoutLogs([tapedOut(OTHER, 42n, ME)], CIRCUITS, ME, 2n)).toBeNull();
  });
  it('returns null when the transaction taped nothing out', () => {
    expect(circuitFromTapeoutLogs([], CIRCUITS, ME, 2n)).toBeNull();
  });
});
