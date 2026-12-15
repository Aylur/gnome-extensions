import { defineConfig, type RolldownOptions } from "rolldown";

export { defineConfig };

function entryFileNames(chunk: {
  name: string;
  facadeModuleId?: string | null;
}): string {
  const id = chunk.facadeModuleId ?? "";
  const i = id.lastIndexOf("/node_modules/");
  if (i === -1) {
    // bundler runtime helpers, e.g. "\0@oxc-project+runtime@0.147.0/helpers/esm/decorate.js"
    const helper = id.match(
      /@oxc-project[+/]runtime@[^/]+\/helpers\/esm\/(.+?)(\.[cm]?js)?$/,
    );
    return helper ? `vendor/helpers/${helper[1]}.js` : "[name].js";
  }

  // "<pkg>/dist/lib/x.ts" or "@scope/<pkg>/dist/x.ts"
  const rest = id.slice(i + "/node_modules/".length);
  const parts = rest.split("/");
  const pkg = parts[0].startsWith("@") ? parts.slice(0, 2).join("/") : parts[0];
  const inner = parts
    .slice(pkg.startsWith("@") ? 2 : 1)
    .join("/")
    .replace(/^dist\/(lib\/)?/, "")
    .replace(/\.(ts|tsx|mjs|cjs|js)$/, "");

  return `vendor/${pkg}/${inner}.js`;
}

export const base = {
  tsconfig: "tsconfig.json",
  external: /^(gi|resource):|^(gi|gettext|system|console|cairo)$/,
  output: {
    dir: "dist",
    format: "esm",
    preserveModules: true,
    preserveModulesRoot: ".",
    entryFileNames,
    comments: true,
  },
  treeshake: {
    moduleSideEffects: false,
  },
  transform: {
    decorator: {
      emitDecoratorMetadata: false,
      legacy: true,
    },
    jsx: {
      runtime: "automatic",
      importSource: "gnim",
      pure: false,
    },
  },
} satisfies RolldownOptions;
