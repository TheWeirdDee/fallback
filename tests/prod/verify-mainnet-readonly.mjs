// Read-only check that the independent verifier works against X Layer MAINNET public nodes (no keys, no transactions).
// It verifies a real third-party DeWEB site (2.2.0.tape) against a deliberately wrong manifest digest: the correct result
// is a non-match that still shows both node operators responded and the identity resolved at a pinned block.
//   node --experimental-strip-types tests/prod/verify-mainnet-readonly.mjs
import { chainConfig, readContainerState, verifyRelease } from '../../packages/chain/src/index.ts';

const cfg = chainConfig('mainnet');
const st = await readContainerState(cfg, '2.2.0.tape');
const ev = await verifyRelease(
  { chainId: 196, registry: cfg.registry, container: st.container, circuits: st.circuits, tokenId: st.name.split('.')[0], name: st.name, manifestDigest: 'sha256:' + '0'.repeat(64) },
  { config: cfg },
);
console.log(
  JSON.stringify(
    {
      verdict: ev.verdict,
      reasons: ev.reasons,
      pinnedBlock: ev.pinnedBlock,
      nodes: ev.nodes.map((n) => `${n.url} ${n.ok ? 'ok' : 'FAIL ' + n.error}`),
      implementations: ev.implementations,
      identityResolved: !!ev.identity,
      messages: ev.messages,
    },
    null,
    2,
  ),
);
