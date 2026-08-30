import { base, defineConfig } from "../rolldown.base.ts"

export default defineConfig({
  ...base,
  input: ["extension.ts", "prefs.ts"],
  output: {
    dir: "dist",
    format: "esm",
    preserveModules: true,
    comments: true,
  },
})
