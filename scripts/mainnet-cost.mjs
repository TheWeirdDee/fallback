// Read-only: what a first Fallback release costs on X Layer mainnet right now, and what a wallet holds.
//   node --experimental-strip-types scripts/mainnet-cost.mjs [0xWallet]
// Reads live fees from the TapeOut contracts. Sends nothing, signs nothing.
import { formatEther } from 'viem';
import { chainConfig, clientFor, quoteCircuitAcquisition, openerAbi, bindingAbi } from '../packages/chain/src/index.ts';

const cfg = chainConfig('mainnet');
const c = clientFor(cfg);
const wallet = process.argv[2];
let cpu = 0n;
let q;
for (; cpu < 60n; cpu++) {
  q = await quoteCircuitAcquisition(cfg, cpu, c);
  if (q.hasCapacity) break;
}
const [openFee, monthlyFee, gasPrice, block] = await Promise.all([
  c.readContract({ address: cfg.opener, abi: openerAbi, functionName: 'FEE' }),
  c.readContract({ address: cfg.binding, abi: bindingAbi, functionName: 'monthlyFee' }),
  c.getGasPrice(),
  c.getBlockNumber(),
]);
// Gas: publishing the demo site measured ~2.2M gas on the fork (5 files + manifest); setup and circuit ~1M. Generous upper bound.
const gasUnits = 4_000_000n;
const gasCost = gasUnits * gasPrice;
const mint = BigInt(q.steps[0].valueWei);
const tapeout = BigInt(q.steps[1].valueWei);
const total = mint + tapeout + openFee + monthlyFee + gasCost;
const out = {
  block: Number(block),
  processorWithCapacity: Number(cpu),
  feesOKB: {
    mintTransistor: formatEther(mint),
    tapeoutCircuit: formatEther(tapeout),
    openContainer: formatEther(openFee),
    activateNameMonthly: formatEther(monthlyFee),
    gasUpperBound: `${formatEther(gasCost)} (${gasUnits} gas at ${formatEther(gasPrice * 1_000_000_000n)} OKB/Ggas)`,
  },
  totalOKB: formatEther(total),
};
if (wallet) out.walletBalanceOKB = formatEther(await c.getBalance({ address: wallet }));
console.log(JSON.stringify(out, null, 2));
