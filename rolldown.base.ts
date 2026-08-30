// Base rolldown options shared by every extension.
// Import with `import { base, defineConfig } from "../rolldown.config.ts"` and spread `base`.

import { defineConfig, type RolldownOptions } from "rolldown";

export { defineConfig };

export const base = {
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
  },
} satisfies RolldownOptions;
