// Local TEST chain: an anvil fork of X Layer mainnet (chain id 196) on 127.0.0.1:8545. No real funds; state is local and disposable.
// Needs Foundry's anvil (default ~/.foundry/bin/anvil, or set ANVIL_BIN) and internet access to https://rpc.xlayer.tech.
import { spawn } from 'node:child_process';
import { homedir } from 'node:os';
import { join } from 'node:path';

const bin = process.env.ANVIL_BIN ?? join(homedir(), '.foundry', 'bin', process.platform === 'win32' ? 'anvil.exe' : 'anvil');
const upstream = process.env.FORK_UPSTREAM ?? 'https://rpc.xlayer.tech';
console.log(`Starting anvil fork of ${upstream} on http://127.0.0.1:8545 (chain id 196). FORK TEST CHAIN, not mainnet. Ctrl+C to stop.`);
const c = spawn(bin, ['--fork-url', upstream, '--chain-id', '196', '--port', '8545', '--auto-impersonate', '--block-time', '2'], { stdio: 'inherit' });
c.on('error', (e) => {
  console.error('Could not start anvil:', e.message, '\nInstall Foundry (https://book.getfoundry.sh/) or set ANVIL_BIN.');
  process.exit(1);
});
c.on('exit', (code) => process.exit(code ?? 0));
process.on('SIGINT', () => c.kill());
