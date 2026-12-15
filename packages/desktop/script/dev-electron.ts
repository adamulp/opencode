import { createHash } from "node:crypto"
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { run } from "./utils"

export async function prepareDevElectron() {
  const electron = dirname(fileURLToPath(import.meta.resolve("electron/package.json")))
  const icon = join(import.meta.dirname, "../icons/dev/icon.icns")

  const hash = createHash("sha256")
    .update(electron)
    .update(process.arch)
    .update(await readFile(join(electron, "package.json")))
    .update(await readFile(icon))
    .update(await readFile(fileURLToPath(import.meta.url)))
    .digest("hex")
    .slice(0, 16)

  const root = join(import.meta.dirname, "../node_modules/.cache/opencode-dev", hash)
  const bundle = join(root, "OpenCode Dev.app")
  // Electron uses the executable's name to distinguish development from packaged apps.
  const executable = join(bundle, "Contents/MacOS/Electron")

  if (await readFile(join(root, "ready")).then(
    () => true,
    () => false,
  ))
    return executable

  // macOS reads the Dock and app-switcher identity from the bundle, even after app.setName().
  await mkdir(root, { recursive: true })
  run("ditto", [join(electron, "dist/Electron.app"), bundle])
  const plist = join(bundle, "Contents/Info.plist")

  for (const key of ["CFBundleName", "CFBundleDisplayName"]) {
    run("plutil", ["-replace", key, "-string", "OpenCode Dev", plist])
  }

  run("plutil", ["-replace", "CFBundleIdentifier", "-string", "ai.opencode.desktop.dev", plist])
  run("plutil", ["-insert", "NSAutoFillRequiresTextContentTypeForOneTimeCodeOnMac", "-bool", "true", plist])
  await copyFile(icon, join(bundle, "Contents/Resources/electron.icns"))
  // Changing the bundle resources invalidates Electron's signature.
  run("codesign", ["--force", "--deep", "--sign", "-", bundle])
  await writeFile(join(root, "ready"), "")

  return executable
}
