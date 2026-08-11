import { defineConfig } from "rolldown"
import { url } from "./metadata.json"

declare global {
  const process: {
    env: Record<string, string | undefined>
  }
}

const DOCS_URL = "https://github.com/Aylur/gnome-extensions/blob/main/gnofi/docs/IPC.md"
const DONATORS =
  "https://raw.githubusercontent.com/Aylur/gnome-extensions/refs/heads/main/gnofi/donators.json"

const version = process.env.GNOFI_VERSION ?? "dirty"
const devel = process.env.GNOFI_DEVEL === "true"

export default defineConfig({
  input: ["extension.ts", "prefs.ts"],
  tsconfig: "tsconfig.json",
  external: /^(gi|resource):/,
  output: {
    dir: "dist",
    format: "esm",
    preserveModules: true,
    comments: true,
  },
  treeshake: {
    moduleSideEffects: false,
  },
  transform: {
    decorator: {
      emitDecoratorMetadata: true,
      legacy: true,
    },
    jsx: {
      runtime: "automatic",
      importSource: "gnim",
      pure: false,
    },
    define: {
      "import.meta.VERSION": JSON.stringify(version),
      "import.meta.DEVEL": String(devel),
      "import.meta.GIT_URL": JSON.stringify(url),
      "import.meta.EXAMPLES_URL": JSON.stringify(`${url}/tree/main/examples`),
      "import.meta.DONATORS_LIST_URL": JSON.stringify(DONATORS),
      "import.meta.BUGS_URL": JSON.stringify(`${url}/issues/new`),
      "import.meta.DOCS_URL": JSON.stringify(DOCS_URL),
    },
  },
})
