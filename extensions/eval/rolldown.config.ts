import { base, defineConfig } from "../../rolldown.base"

export default defineConfig([
  {
    ...base,
    input: "extension.ts",
    output: {
      file: "dist/extension.js",
      format: "esm",
    },
  },
  {
    ...base,
    input: "src/client.ts",
    output: {
      file: "build/gnome-eval",
      format: "esm",
    },
  },
])
