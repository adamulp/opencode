#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT_DIR="${REPO_ROOT}/build"
OUT_FILE="${OUT_DIR}/opencode-cli.mjs"
ENTRY="${REPO_ROOT}/packages/cli/src/index.ts"

mkdir -p "${OUT_DIR}"

pnpm --dir "${REPO_ROOT}" install --ignore-scripts

if [ -x "${REPO_ROOT}/node_modules/.bin/esbuild" ]; then
  ESBUILD_BIN="${REPO_ROOT}/node_modules/.bin/esbuild"
elif pnpm --dir "${REPO_ROOT}" exec esbuild --version >/dev/null 2>&1; then
  ESBUILD_BIN="pnpm --dir ${REPO_ROOT} exec esbuild"
else
  ESBUILD_BIN="npx --yes esbuild"
fi

${ESBUILD_BIN} "${ENTRY}" \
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
  --outfile="${OUT_FILE}"

echo "Built ${OUT_FILE}"
