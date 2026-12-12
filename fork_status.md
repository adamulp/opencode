# OpenCode Node.js Bundle — Checkpoint

## Goal & Status
- **Goal:** Run OpenCode CLI without Bun on a Linux host lacking SSE4.1/4.2 CPU support, using Node.js v22+ and a single-file ESM bundle (`opencode-cli.mjs`) to drop into the extracted `.deb` package (`/opt/OpenCode/resources/opencode-cli`).
- **Status:** `opencode-cli.mjs` builds cleanly (~42.8 MB) and executes `node ./opencode-cli.mjs --help` successfully on Node.js v22.23.5. Otherwise, code is non-functional at present.

## Source Patches Applied
1. **`opencode/packages/cli/src/acp/permission.ts`:** Moved `import { readFile } from "node:fs/promises"` to its own top-level import line outside the multi-line `./tool` import block.
2. **`opencode/packages/cli/src/framework/runtime.ts` (line 115):** Replaced circular self-reexport `export * as Runtime from "./runtime"` with explicit object export to prevent `esbuild` async `__esm` top-level `await` deadlock:
   ```ts
   export const Runtime = {
     handler,
     handlers,
     run,
   }
3. Added some pnpm yaml
4. Removed some Bun api stuff; lots of Bun remnants persist due to dependency chain of the CLI.


## **Working Build Command**

Bash

```
NODE_PATH=./opencode/node_modules npx --yes esbuild ./opencode/packages/cli/src/index.ts \
  --bundle \
  --platform=node \
  --format=esm \
  --target=node22 \
  --main-fields=module,main \
  --banner:js='import { createRequire as __opencodeCreateRequire } from "node:module"; const require = __opencodeCreateRequire(import.meta.url);' \
  --jsx=automatic \
  --jsx-import-source=@opentui/solid \
  --external:virtual:opencode-app-assets \
  --loader:.node=empty \
  --outfile=./opencode-cli.mjs
```

## **Known Constraints & Next Steps**

1. **Runtime caveats:** node:sqlite emits an experimental warning unless \--no-warnings is passed; native .node modules (e.g., ffi-rs) are stubbed via \--loader:.node=empty.  
2. **Smoke-test subcommands:** Verify debug paths, debug config, models \--standalone, and interactive TUI/mini behavior before packaging.  
3. **Target deployment & .deb repack:**  
   * Test official linux-x64 Node.js v22+ tarball binary (not Snap) \+ opencode-cli.mjs on the non-SSE4 CPU to confirm no SIGILL.  
   * Wrap execution with \#\!/bin/sh \+ exec /path/to/node \--no-warnings /opt/OpenCode/resources/opencode-cli.mjs "\$@" when repacking the .deb.
4. Fix various issues after analysis for global Bun replacement.

