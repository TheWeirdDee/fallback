# CI fork lifecycle fix — 2026-12-07

Local X Layer fork test environment only; not a mainnet result.

Failure: https://github.com/TheWeirdDee/fallback/actions/runs/47917812604
(commit 022324e). Downloaded log: `ci-47917812604-failure.txt`.
The acquisition file passed at 21:02:45 UTC; the verification file lost its
localhost RPC at 21:02:47 UTC while opening its container. Both files run in
parallel, share FORK_PORT, and stop their owned Anvil in afterAll. The shorter
file can therefore stop the fork during the longer file's setup. This race
fits the observed timing; it is not evidence of a mainnet transaction failure.

The integration command now uses `--no-file-parallelism`. Teardown captures
its own process and awaits its exit before the next file can reuse the port.
RUNBOOK.md documents the shared-port constraint. Assertions are unchanged.

Validation: `npm run check` passed (typecheck, lint, 219 unit tests). The local
fork integration run with DEBUG_FORK=1 is still in setup at the time of this
note. No integration or E2E pass is claimed. GitHub CI must confirm the Linux
result. No product routes or verification verdicts changed.
