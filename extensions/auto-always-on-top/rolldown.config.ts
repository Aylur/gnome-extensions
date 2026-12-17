import { base, defineConfig } from "../../rolldown.base.ts"

export default defineConfig({
  ...base,
  input: ["extension.ts", "prefs.ts"],
  transform: {
    ...base.transform,
    define: {
      "import.meta.GNIM_DEV": JSON.stringify(false),
      "import.meta.GNIM_DISABLE_GLOBAL_OVERRIDES": JSON.stringify(true),
    },
  },
})
