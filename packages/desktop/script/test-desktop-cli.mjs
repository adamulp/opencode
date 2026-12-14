import { build } from "esbuild"
import { spawnSync } from "node:child_process"
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"

const output = await mkdtemp(join(tmpdir(), "opencode-desktop-cli-test-"))

try {
  await build({
    entryPoints: {
      "desktop-cli-state": join(import.meta.dirname, "../src/main/service/desktop-cli-state.node-test.ts"),
      "desktop-cli-utils": join(import.meta.dirname, "utils.node-test.ts"),
    },
    bundle: true,
    platform: "node",
    format: "esm",
    outExtension: { ".js": ".mjs" },
    outdir: output,
    external: ["bun"],
  })

  const result = spawnSync(
    process.execPath,
    ["--test", join(output, "desktop-cli-state.mjs"), join(output, "desktop-cli-utils.mjs")],
    { stdio: "inherit" },
  )

  if (result.error) throw result.error
  if (result.status !== 0) process.exitCode = result.status ?? 1
} finally {
  await rm(output, { recursive: true, force: true })
}
