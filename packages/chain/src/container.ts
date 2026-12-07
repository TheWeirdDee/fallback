// Container preparation: what must exist before files can be written, and what it costs (read LIVE from chain).
// Fees are owner-adjustable and changed since third-party notes were written, so nothing here is hard-coded.
import { createPublicClient, encodeFunctionData, formatEther, http, parseEventLogs, type Log, type PublicClient } from 'viem';
import { bindingAbi, circuitsAbi, factoryAbi, openerAbi, transistorsAbi } from './abi.ts';
import type { Address, ChainConfig, Hex } from './config.ts';

export interface ContainerState {
  circuits: Address;
  tokenId: bigint;
  cpuNumber: bigint;
  name: string;
  owner: Address;
  container: Address;
  opened: boolean;
  activated: boolean;
  editorIsOwner: (wallet: string) => boolean;
}
export interface SetupStep {
  id: string;
  label: string;
  to: Address;
  data: Hex;
  valueWei: string;
  valueOKB: string;
  why: string;
}
export interface SetupQuote {
  openFeeWei: string;
  monthlyFeeWei: string;
  gasPriceWei: string;
  steps: SetupStep[];
  totalValueWei: string;
  totalValueOKB: string;
  note: string;
}

export const clientFor = (cfg: ChainConfig, url?: string): PublicClient => createPublicClient({ transport: http(url ?? cfg.rpcs[0], { timeout: 20_000, retryCount: 1 }) }) as PublicClient;

/** `27.2.2.tape` -> { tokenId, cpuNumber } for X Layer (area 2). */
export function parseXLayerName(name: string): { tokenId: bigint; cpuNumber: bigint } | null {
  const m = /^([1-9][0-9]*)\.2\.(0|[1-9][0-9]*)(?:\.tape)?$/.exec(name.trim().toLowerCase());
  return m ? { tokenId: BigInt(m[1]!), cpuNumber: BigInt(m[2]!) } : null;
}

export async function readContainerState(cfg: ChainConfig, name: string, client: PublicClient = clientFor(cfg)): Promise<ContainerState> {
  const p = parseXLayerName(name);
  if (!p) throw new Error('Enter an X Layer circuit name like 27.2.2.tape (circuit #27 on processor 2).');
  const circuits = (await client.readContract({ address: cfg.factory, abi: factoryAbi, functionName: 'cpuAt', args: [p.cpuNumber] })) as Address;
  const [owner, container, opened] = await Promise.all([
    client.readContract({ address: circuits, abi: circuitsAbi, functionName: 'ownerOf', args: [p.tokenId] }) as Promise<Address>,
    client.readContract({ address: cfg.opener, abi: openerAbi, functionName: 'accountOf', args: [circuits, p.tokenId] }) as Promise<Address>,
    client.readContract({ address: cfg.opener, abi: openerAbi, functionName: 'isOpened', args: [circuits, p.tokenId] }) as Promise<boolean>,
  ]);
  const normalizedName = `${p.tokenId}.2.${p.cpuNumber}.tape`;
  const [byContainer, byName] = await Promise.all([
    client.readContract({ address: cfg.binding, abi: bindingAbi, functionName: 'isContainerLive', args: [container] }).catch(() => false) as Promise<boolean>,
    client.readContract({ address: cfg.binding, abi: bindingAbi, functionName: 'isLive', args: [normalizedName, container] }).catch(() => false) as Promise<boolean>,
  ]);
  return {
    circuits,
    tokenId: p.tokenId,
    cpuNumber: p.cpuNumber,
    name: normalizedName,
    owner,
    container,
    opened,
    activated: byContainer || byName,
    editorIsOwner: (w) => w.toLowerCase() === owner.toLowerCase(),
  };
}

/** Steps still needed to make the container able to hold a site, with live fees. */
export async function quoteSetup(cfg: ChainConfig, st: ContainerState, months = 1, client: PublicClient = clientFor(cfg)): Promise<SetupQuote> {
  const [openFee, monthlyFee, gasPrice] = await Promise.all([
    client.readContract({ address: cfg.opener, abi: openerAbi, functionName: 'FEE' }) as Promise<bigint>,
    client.readContract({ address: cfg.binding, abi: bindingAbi, functionName: 'monthlyFee' }) as Promise<bigint>,
    client.getGasPrice(),
  ]);
  const steps: SetupStep[] = [];
  if (!st.opened)
    steps.push({
      id: 'open',
      label: `Open the container for ${st.name}`,
      to: cfg.opener,
      data: encodeFunctionData({ abi: openerAbi, functionName: 'open', args: [st.circuits, st.tokenId] }),
      valueWei: openFee.toString(),
      valueOKB: formatEther(openFee),
      why: 'Creates the on-chain account that holds the site. Fee read from the opener contract.',
    });
  if (!st.activated)
    steps.push({
      id: 'activate',
      label: `Activate ${st.name} for ${months} month${months === 1 ? '' : 's'}`,
      to: cfg.binding,
      data: encodeFunctionData({ abi: bindingAbi, functionName: 'bind', args: [st.name, st.container, BigInt(months)] }),
      valueWei: (monthlyFee * BigInt(months)).toString(),
      valueOKB: formatEther(monthlyFee * BigInt(months)),
      why: 'TapeOut only serves activated names. Monthly fee read from the payment contract (it can change).',
    });
  const total = steps.reduce((s, x) => s + BigInt(x.valueWei), 0n);
  return {
    openFeeWei: openFee.toString(),
    monthlyFeeWei: monthlyFee.toString(),
    gasPriceWei: gasPrice.toString(),
    steps,
    totalValueWei: total.toString(),
    totalValueOKB: formatEther(total),
    note: 'Read live from the chain at the time shown. Fees are set by the contract owner and can change before you sign.',
  };
}

export interface CircuitAcquisitionQuote {
  cpuNumber: string;
  circuits: Address;
  transistors: Address;
  hasCapacity: boolean;
  gasPriceWei: string;
  steps: SetupStep[];
  totalValueWei: string;
  totalValueOKB: string;
  note: string;
}

/** Processors (CPUs) are numbered from 0 on the factory. Returns null past the last one. */
async function processorAt(cfg: ChainConfig, cpuNumber: bigint, client: PublicClient): Promise<{ circuits: Address; transistors: Address } | null> {
  const circuits = (await client.readContract({ address: cfg.factory, abi: factoryAbi, functionName: 'cpuAt', args: [cpuNumber] }).catch(() => null)) as Address | null;
  if (!circuits || /^0x0{40}$/i.test(circuits)) return null;
  const transistors = (await client.readContract({ address: circuits, abi: circuitsAbi, functionName: 'transistors' })) as Address;
  return { circuits, transistors };
}

/**
 * First existing processor, from `start`, that can still mint a transistor. New users take a circuit on an existing
 * processor because `createCPU` reverts on the live factory (evidence/PHASE0-GO-NO-GO.md). Bounded scan; null if none.
 */
export async function findProcessorWithCapacity(cfg: ChainConfig, client: PublicClient = clientFor(cfg), start = 0n, maxScan = 64): Promise<bigint | null> {
  for (let i = start; i < start + BigInt(maxScan); i++) {
    const p = await processorAt(cfg, i, client);
    if (!p) return null;
    const [cap, minted] = await Promise.all([
      client.readContract({ address: p.transistors, abi: transistorsAbi, functionName: 'supplyCap' }) as Promise<bigint>,
      client.readContract({ address: p.transistors, abi: transistorsAbi, functionName: 'minted' }) as Promise<bigint>,
    ]);
    if (minted < cap) return i;
  }
  return null;
}

/** Acquire a circuit on an existing processor: mint 1 NAND transistor, then tape out a 1-gate circuit. Fees read live. */
export async function quoteCircuitAcquisition(cfg: ChainConfig, cpuNumber: bigint, client: PublicClient = clientFor(cfg)): Promise<CircuitAcquisitionQuote> {
  const p = await processorAt(cfg, cpuNumber, client);
  if (!p) throw new Error(`Processor ${cpuNumber} does not exist on this chain.`);
  const { circuits, transistors } = p;
  const [mintPrice, protocolFee, tapeoutFee, cap, minted, gasPrice] = await Promise.all([
    client.readContract({ address: transistors, abi: transistorsAbi, functionName: 'mintPrice' }) as Promise<bigint>,
    client.readContract({ address: transistors, abi: transistorsAbi, functionName: 'protocolFee' }) as Promise<bigint>,
    client.readContract({ address: circuits, abi: circuitsAbi, functionName: 'TAPEOUT_FEE' }) as Promise<bigint>,
    client.readContract({ address: transistors, abi: transistorsAbi, functionName: 'supplyCap' }) as Promise<bigint>,
    client.readContract({ address: transistors, abi: transistorsAbi, functionName: 'minted' }) as Promise<bigint>,
    client.getGasPrice(),
  ]);
  const mintValue = mintPrice + protocolFee;
  return {
    cpuNumber: cpuNumber.toString(),
    circuits,
    transistors,
    hasCapacity: minted < cap,
    gasPriceWei: gasPrice.toString(),
    steps: [
      {
        id: 'mint',
        label: `Mint 1 NAND transistor on processor ${cpuNumber}`,
        to: transistors,
        data: encodeFunctionData({ abi: transistorsAbi, functionName: 'mint', args: [0n, 1n] }),
        valueWei: mintValue.toString(),
        valueOKB: formatEther(mintValue),
        why: 'A circuit is built from transistors. Mint price plus protocol fee, read from the transistor contract.',
      },
      {
        id: 'tapeout',
        label: 'Tape out a 1-gate circuit (becomes your site container)',
        to: circuits,
        data: encodeFunctionData({ abi: circuitsAbi, functionName: 'tapeout', args: ['0x00000002000003', 2, 1] }),
        valueWei: tapeoutFee.toString(),
        valueOKB: formatEther(tapeoutFee),
        why: 'Turns the transistor into a circuit NFT you own. Its number becomes your circuit name. Fee read from the circuits contract.',
      },
    ],
    totalValueWei: (mintValue + tapeoutFee).toString(),
    totalValueOKB: formatEther(mintValue + tapeoutFee),
    note: 'Read live from the chain. Opening the container and activating its name come next and are priced separately.',
  };
}

/** The circuit a tape-out transaction created, read from its `TapedOut` log on the given circuits contract. */
export function circuitFromTapeoutLogs(logs: readonly Log[], circuits: Address, author: string, cpuNumber: bigint): { tokenId: bigint; name: string } | null {
  const ours = logs.filter((l) => l.address.toLowerCase() === circuits.toLowerCase());
  const ev = parseEventLogs({ abi: circuitsAbi, logs: ours as Log[], eventName: 'TapedOut' }).find((e) => e.args.author.toLowerCase() === author.toLowerCase());
  return ev ? { tokenId: ev.args.circuitId, name: `${ev.args.circuitId}.2.${cpuNumber}.tape` } : null;
}
