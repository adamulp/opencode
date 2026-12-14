import assert from "node:assert/strict"
import { test } from "node:test"
import { getCurrentCli } from "./utils"

const targets = [
  {
    target: "darwin-arm64",
    package: "@opencode/cli-node-darwin-arm64",
    binary: "opencode2-node",
    distribution: "node",
  },
  {
    target: "darwin-x64",
    package: "@opencode/cli-darwin-x64-baseline",
    binary: "opencode",
    distribution: "cli",
  },
  {
    target: "windows-arm64",
    package: "@opencode/cli-node-windows-arm64",
    binary: "opencode2-node",
    distribution: "node",
  },
  {
    target: "windows-x64",
    package: "@opencode/cli-node-windows-x64",
    binary: "opencode2-node",
    distribution: "node",
  },
  {
    target: "linux-x64",
    package: "@opencode/cli-node-linux-x64",
    binary: "opencode2-node",
    distribution: "node",
  },
  {
    target: "linux-arm64",
    package: "@opencode/cli-node-linux-arm64",
    binary: "opencode2-node",
    distribution: "node",
  },
]

for (const expected of targets) {
  test(`resolves the ${expected.target} desktop CLI artifact`, () => {
    const actual = getCurrentCli(expected.target)
    assert.equal(actual.package, expected.package)
    assert.equal(actual.binary, expected.binary)
    assert.equal(actual.distribution, expected.distribution)
  })
}
