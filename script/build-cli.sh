#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

target="${OPENCODE_TARGET:-}"
if [[ -n "$target" ]]; then
  if [[ "$target" == "darwin-x64" ]]; then
    printf 'The Node SEA CLI does not support the darwin-x64 target\n' >&2
    exit 2
  fi
  OPENCODE_TARGET="$target" bun run --cwd "$REPO_ROOT/packages/cli" build:node
else
  bun run --cwd "$REPO_ROOT/packages/cli" build:node --single
fi

printf 'Built standalone Node CLI package(s) in %s/packages/cli/dist/node\n' "$REPO_ROOT"
