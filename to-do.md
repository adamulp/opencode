# Resume checklist: Bun-free desktop and Node CLI

## Current state

- Branch: `fix-desktop-integration`; worktree changes are uncommitted.
- The original migration is incomplete. Do not mark it done until the remaining items below are resolved and verified.
- `vscode_agent_throttle.py` and `vscode_agent_throttle.md` are in the repository root.
- The correct desktop packaging command is `pnpm --dir packages/desktop run pack`. Do **not** use `pnpm --dir packages/desktop pack`: that invokes pnpm's built-in tarball command.

## Verified

- Node SEA CLI single-target build succeeded and its generated executable passed `--version` and `--help`. It was initially run through Snap Node, so rerun it below with direct Node 26 to verify it under the requested quota.
- With Bun excluded from `PATH`, `pnpm --dir packages/desktop test` passed all 10 tests.
- With Bun excluded from `PATH`, `pnpm --dir packages/desktop migration` passed.
- Desktop production build passed with direct Node 26 and no Bun.
- Desktop typecheck exits 2 with four errors in referenced app/gui-plugin `FileTreeOptions` usage (`onExpansionChange`, `middleTruncate`, and their implicit-any parameters); these are outside the desktop script changes.
- The throttle helper's `/bin/sleep` smoke test passed and showed `cpu.max=10000 100000` at 10%.
- A real desktop build process was verified in its systemd cgroup with `cpu.max=60000 100000` and throttling recorded in `cpu.stat`.

## First action when resuming

Check whether the desktop packaging command is still running before starting another build:

```sh
systemctl --user show vscode-agent-desktop-pack.service \
  -p ActiveState -p ControlGroup -p CPUQuotaPerSecUSec -p CPUUsageNSec
```

If active, read the existing command result/session and wait for it; do not start a duplicate pack. At last check, `pnpm --dir packages/desktop run pack` was active in that unit, using direct Node 26, with `CPUQuota=60%`.

## Important CPU/runtime constraint

The default `/snap/bin/node` can move Node into a separate Snap cgroup, outside the transient unit quota. Use the direct Node 26 binary already staged at:

```text
packages/cli/.cache/node/node-v26.4.0-linux-x64/bin/node
```

Pass its directory using `--node-bin`. Verify the Node PID's `/proc/<pid>/cgroup` includes the transient unit and the unit's `cpu.max` is `60000 100000`. Do not assume the quota applies just because `systemd-run` started successfully.

Example Bun-free `PATH` for this environment:

```sh
env PATH=/snap/bin:/usr/local/bin:/usr/bin:/bin /usr/bin/python3 vscode_agent_throttle.py \
  --node-bin packages/cli/.cache/node/node-v26.4.0-linux-x64/bin \
  --unit vscode-agent-cli-build --quota 60 \
  --env OPENCODE_APP_ARCHIVE=dist-node/assets/app-archive.bin -- \
  pnpm --dir packages/cli run build:node -- --single
```

The existing archive is at `packages/cli/dist-node/assets/app-archive.bin`; it avoids rebuilding the web UI during the repeat CLI build. The `--env` value is resolved relative to `packages/cli` by the CLI builder.

## Remaining work

1. Finish/verify the active desktop packaging run. Confirm non-empty output under `dist/desktop`.
2. Rerun the single-target CLI build with the direct Node 26 command above and Bun absent from `PATH`; verify the resulting executable and output directory.
3. Review the Bun paths still in scope:
   - `packages/cli/package.json` still has a Bun `test` script.
   - `packages/cli/script/build.ts` remains the legacy Bun CLI builder.
   - `packages/cli/script/service-smoke.ts`, `catalog-smoke.ts`, and `stage-windows-helpers.ts` use Bun.
   - `.github/workflows/release.yml` still invokes Bun for Node CLI build/smoke and desktop build/pack steps.
   - Desktop test source files still import `bun:test`, although the desktop package's active `test` script now runs the Node-only `script/test-desktop-cli.mjs`.
   Decide which references are part of the requested Node SEA/desktop scope and convert or explicitly justify them; don't silently claim all CLI testing/build paths are Bun-free.
4. Resolve the Darwin x64 desktop fallback in `packages/desktop/script/utils.ts`: it still selects `distribution: "cli"` because Node 26.4 SEA does not support macOS x64. The user explicitly requested a Node-compatible fallback; this remains unresolved.
5. After changes, run the Bun-free desktop test, migration, production build, and `pnpm --dir packages/desktop run pack` through `vscode_agent_throttle.py` using direct Node 26. Recheck typecheck and report the existing upstream errors accurately.
6. Run `git diff --check`, inspect the final diff, and keep this task uncommitted unless asked otherwise.

## Build commands

From the repository root, under the helper and direct Node 26:

```sh
pnpm --dir packages/desktop test
pnpm --dir packages/desktop migration
pnpm --dir packages/desktop run typecheck
pnpm --dir packages/desktop run build
pnpm --dir packages/desktop run pack
```

Use unique `--unit` names for concurrent jobs, but prefer running heavy build/package commands serially to keep total CPU use low.
