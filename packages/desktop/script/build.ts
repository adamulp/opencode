import { stat } from "node:fs/promises"
import path from "node:path"
import {
  copyBuiltCliToResources,
  downloadCliToResources,
  getCurrentCli,
  resolveChannel,
  run,
  runNodeScript,
} from "./utils"
import { verifyBundles } from "./verify-bundles"

// Prepares resources/ (icons, metainfo, the bundled CLI) for OPENCODE_CHANNEL and builds the app into out/.
// Prefer a local Node SEA CLI. Build it for Node SEA targets when absent; darwin-x64 remains on the existing CLI
// distribution because Node 26 SEA does not support it.
const dir = path.resolve(import.meta.dirname, "..")

const channel = resolveChannel()

process.chdir(dir)

runNodeScript(path.join(dir, "script/copy-icons.ts"), [channel], dir)
runNodeScript(path.join(dir, "script/copy-metainfo.ts"), [channel], dir)

const target = getCurrentCli()
const cli = path.resolve(dir, "../cli/dist", ...(target.distribution === "node" ? ["node"] : []))
const packagePath = path.join(cli, target.package.replace("@opencode/", ""))
const built = await stat(packagePath).then(
  () => true,
  () => false,
)

if (!built && target.distribution === "node") {
  run("pnpm", ["--dir", path.resolve(dir, "../cli"), "run", "build:node", "--", "--single"], dir)
}

const available = built || (await stat(packagePath).then(
  () => true,
  () => false,
))

if (channel === "prod" && !available)
  throw new Error(`Production desktop builds bundle the CLI from ${cli}; build it first`)

if (available) await copyBuiltCliToResources(cli)

if (!available) await downloadCliToResources(channel === "beta" ? "beta" : undefined)

run("pnpm", ["exec", "electron-vite", "build"], dir)

await verifyBundles(path.join(dir, "out"))
