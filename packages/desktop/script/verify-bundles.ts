import { readdir, readFile } from "node:fs/promises"
import path from "node:path"
import { Script, SourceTextModule } from "node:vm"

const targets = ["main", "preload"] as const

// Parses every built main and preload bundle without executing it, catching syntax and early
// redeclaration errors even in chunks that the app loads lazily at runtime.
export async function verifyBundles(outDir: string) {
  const failures: string[] = []

  for (const target of targets) {
    const dir = path.join(outDir, target)
    const files = await sourceFiles(dir)

    if (files.length === 0) throw new Error(`Expected built chunks in ${dir}, found none`)

    const errors = await Promise.all(
      files.sort().map(async (file) => {
        const label = `${target}/${file.replaceAll("\\", "/")}`
        const error = parseError(await readFile(path.join(dir, file), "utf8"), label)

        return error ? `${label}: ${error}` : undefined
      }),
    )

    failures.push(...errors.filter((item): item is string => item !== undefined))
  }

  if (failures.length > 0) throw new Error(`Desktop bundle syntax check failed:\n${failures.join("\n")}`)
}

async function sourceFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true }).catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return []
    throw error
  })

  return (
    await Promise.all(
      entries.map(async (entry) => {
        const file = path.join(dir, entry.name)
        if (entry.isDirectory()) return (await sourceFiles(file)).map((item) => path.join(entry.name, item))
        return /\.(?:js|cjs|mjs)$/.test(entry.name) ? [entry.name] : []
      }),
    )
  ).flat()
}

function parseError(code: string, identifier: string) {
  const source = code.replace(/^#!.*\r?\n/, "\n")

  try {
    if (identifier.endsWith(".cjs")) {
      new Script(`(function (exports, require, module, __filename, __dirname) { ${source}\n})`, {
        filename: identifier,
      })

      return undefined
    }

    new SourceTextModule(source, { identifier })

    return undefined
  } catch (error) {
    return error instanceof Error ? error.message : String(error)
  }
}
