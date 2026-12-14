#!/usr/bin/env bun
import { $ } from "bun"
import { exists } from "node:fs/promises"
import path from "node:path"
import { copyBuiltCliToResources, downloadCliToResources, getCurrentCli, resolveChannel } from "./utils"
import { verifyBundles } from "./verify-bundles"

// Prepares resources/ (icons, metainfo, the bundled CLI) for OPENCODE_CHANNEL and builds the app into out/.
// Prefer a local Node SEA CLI. Build it for Node SEA targets when absent; darwin-x64 remains on the existing CLI
// distribution because Node 26 SEA does not support it.
const dir = path.resolve(import.meta.dir, "..")

const channel = resolveChannel()

process.chdir(dir)

await $`bun ./script/copy-icons.ts ${channel}`

await $`bun ./script/copy-metainfo.ts ${channel}`

const target = getCurrentCli()
const cli = path.resolve(dir, "../cli/dist", ...(target.distribution === "node" ? ["node"] : []))
const built = await exists(path.join(cli, target.package.replace("@opencode/", "")))

if (!built && target.distribution === "node") await $`bun run --cwd ../cli build:node --single`

const available = built || (await exists(path.join(cli, target.package.replace("@opencode/", ""))))

if (channel === "prod" && !available)
  throw new Error(`Production desktop builds bundle the CLI from ${cli}; build it first`)

if (available) await copyBuiltCliToResources(cli)

if (!available) await downloadCliToResources(channel === "beta" ? "beta" : undefined)

await $`bunx electron-vite build`

await verifyBundles(path.join(dir, "out"))
