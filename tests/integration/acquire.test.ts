// Circuit acquisition for operators who own no circuit yet, against a LOCAL FORK of X Layer (real TapeOut bytecode).
// A throwaway key funded with anvil_setBalance signs the exact transactions the dashboard asks the operator's wallet
// to sign. Fork result only; not a mainnet result.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { toHex, type Address } from 'viem';
import { circuitFromTapeoutLogs, findProcessorWithCapacity, quoteCircuitAcquisition, quoteSetup, readContainerState } from '@fallback/chain';
import { clients, ensureFork, forkConfig } from './helpers/fork.ts';

let stop: () => Promise<void>;
beforeAll(async () => {
  stop = await ensureFork();
}, 300_000);
afterAll(async () => stop?.());

describe('getting a circuit from the dashboard (fork)', () => {
  it('finds a processor with capacity, quotes live fees, and the signed steps yield an owned circuit ready for setup', async () => {
    const cfg = forkConfig();
    const { pub, wallet, account } = clients();
    await pub.request({ method: 'anvil_setBalance' as never, params: [account.address, toHex(10n ** 18n)] as never });

    const cpu = await findProcessorWithCapacity(cfg, pub);
    expect(cpu).not.toBeNull();
    const quote = await quoteCircuitAcquisition(cfg, cpu!, pub);
    expect(quote.hasCapacity).toBe(true);
    expect(quote.steps.map((s) => s.id)).toEqual(['mint', 'tapeout']);
    expect(BigInt(quote.totalValueWei)).toBe(quote.steps.reduce((s, x) => s + BigInt(x.valueWei), 0n));

    let tapeoutLogs: Awaited<ReturnType<typeof pub.waitForTransactionReceipt>>['logs'] = [];
    for (const step of quote.steps) {
      const hash = await wallet.sendTransaction({ account, chain: undefined, to: step.to as Address, data: step.data as `0x${string}`, value: BigInt(step.valueWei) });
      const receipt = await pub.waitForTransactionReceipt({ hash, timeout: 120_000 });
      expect(receipt.status).toBe('success');
      if (step.id === 'tapeout') tapeoutLogs = receipt.logs;
    }

    const found = circuitFromTapeoutLogs(tapeoutLogs, quote.circuits, account.address, cpu!);
    expect(found).not.toBeNull();
    expect(found!.name).toMatch(new RegExp(`^\\d+\\.2\\.${cpu}\\.tape$`));
    // the same receipt does not resolve for a different author
    expect(circuitFromTapeoutLogs(tapeoutLogs, quote.circuits, '0x000000000000000000000000000000000000dEaD', cpu!)).toBeNull();

    const st = await readContainerState(cfg, found!.name, pub);
    expect(st.owner.toLowerCase()).toBe(account.address.toLowerCase());
    expect(st.opened).toBe(false);
    const setup = await quoteSetup(cfg, st, 1, pub);
    expect(setup.steps.map((s) => s.id)).toEqual(['open', 'activate']);
  }, 300_000);
});
