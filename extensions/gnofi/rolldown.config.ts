import { base, defineConfig } from "../../rolldown.base"
import { url } from "./metadata.json"

declare global {
  const process: {
    env: Record<string, string | undefined>
  }
}

const DOCS_URL =
  "https://github.com/Aylur/gnome-extensions/blob/main/extensions/gnofi/docs/IPC.md"
const DONATORS =
  "https://raw.githubusercontent.com/Aylur/gnome-extensions/refs/heads/main/extensions/gnofi/donators.json"

const version = process.env.GNOFI_VERSION ?? "dirty"
const devel = process.env.GNOFI_DEVEL === "true"

export default defineConfig({
  ...base,
  input: ["extension.ts", "prefs.ts"],
  transform: {
    ...base.transform,
    define: {
      "import.meta.GNIM_DISABLE_GLOBAL_OVERRIDES": JSON.stringify(true),
      "import.meta.VERSION": JSON.stringify(version),
      "import.meta.DEVEL": String(devel),
      "import.meta.GIT_URL": JSON.stringify(url),
      "import.meta.EXAMPLES_URL": JSON.stringify(
        `${url}/tree/main/extensions/gnofi/examples`,
      ),
      "import.meta.DONATORS_LIST_URL": JSON.stringify(DONATORS),
      "import.meta.BUGS_URL": JSON.stringify(`${url}/issues/new`),
      "import.meta.DOCS_URL": JSON.stringify(DOCS_URL),
    },
  },
})
