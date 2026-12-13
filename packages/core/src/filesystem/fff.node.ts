import { bind, type Init } from "./fff.js"

export type { Directory, DirSearch, File, Init, Mixed, MixedSearch, Picker, Result, Search } from "./fff.js"

const adapter = { current: bind(undefined, "fff unavailable on node runtime") }
export const ready = import("@ff-labs/fff-node")
  .then(({ FileFinder }) => {
    adapter.current = bind(FileFinder, "fff unavailable on node runtime")
  })
  .catch(() => undefined)

export const available = () => adapter.current.available()
export const create = (options: Init) => adapter.current.create(options)

export * as Fff from "./fff.node.js"
