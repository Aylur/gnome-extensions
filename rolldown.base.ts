import { defineConfig, type Plugin, type RolldownOptions } from "rolldown";
import type { parseAst } from "rolldown/parseAst";

const versionlessGiImports: Plugin = {
  name: "versionless-gi-imports",
  resolveId(id, importer) {
    if (!id.startsWith("gi://")) return;
    if (importer?.includes("/node_modules/")) {
      return { id: id.replace(/\?.*$/, ""), external: true };
    }
    return { id, external: true };
  },
};

// extension reviewers reject `export { x as default }`
const inlineExports: Plugin = {
  name: "inline-exports",
  renderChunk(code) {
    type Program = ReturnType<typeof parseAst>;
    type Statement = Program["body"][number];
    type Expression = NonNullable<
      Extract<
        Statement,
        { type: "VariableDeclaration" }
      >["declarations"][number]["init"]
    >;

    type Declaration = {
      kind: "function" | "class" | "variable";
      node: Statement;
    };

    type Edit = { start: number; end: number; text: string };

    function topLevelDeclarations(program: Program) {
      const declarations = new Map<string, Declaration | null>();

      const declare = (name: string, declaration: Declaration | null) => {
        // a name declared twice cannot be resolved without scope analysis
        declarations.set(name, declarations.has(name) ? null : declaration);
      };

      for (const node of program.body) {
        if (node.type === "FunctionDeclaration" && node.id) {
          declare(node.id.name, { kind: "function", node });
        } else if (node.type === "ClassDeclaration" && node.id) {
          declare(node.id.name, { kind: "class", node });
        } else if (node.type === "VariableDeclaration") {
          // a declaration with multiple declarators would export all of them
          const single = node.declarations.length === 1;
          for (const { id } of node.declarations) {
            if (id.type === "Identifier") {
              declare(id.name, single ? { kind: "variable", node } : null);
            }
          }
        }
      }

      return declarations;
    }

    type Occurrence = { name: string; start: number; inFunction: boolean };

    function* occurrences(
      node: unknown,
      inFunction = false,
    ): Generator<Occurrence> {
      if (Array.isArray(node)) {
        for (const child of node) yield* occurrences(child, inFunction);
      } else if (node && typeof node === "object") {
        const type = "type" in node ? node.type : null;
        if (type === "Identifier" && "name" in node && "start" in node) {
          yield {
            name: String(node.name),
            start: Number(node.start),
            inFunction,
          };
        }
        const isFunction =
          type === "FunctionDeclaration" ||
          type === "FunctionExpression" ||
          type === "ArrowFunctionExpression";
        for (const value of Object.values(node)) {
          yield* occurrences(value, inFunction || isFunction);
        }
      }
    }

    // counts every identifier with the name, including shadowing locals and
    // property keys, which only ever makes this more conservative
    function countIdentifiers(occurrences: Occurrence[]) {
      const counts = new Map<string, number>();
      for (const { name } of occurrences) {
        counts.set(name, (counts.get(name) ?? 0) + 1);
      }
      return counts;
    }

    // `export var` cannot be autofixed by eslint's no-var, so this makes
    // a conservative version of the same checks to turn it into `let`
    function canUseLet(
      program: Program,
      occurrences: Occurrence[],
      decl: Statement,
      name: string,
    ) {
      if (decl.type !== "VariableDeclaration" || decl.kind !== "var")
        return false;

      const { id, init } = decl.declarations[0]!;
      const named = occurrences.filter((o) => o.name === name);

      // inside `class X {}` and `function X() {}` the name is their own binding
      const selfNamed =
        (init?.type === "ClassExpression" ||
          init?.type === "FunctionExpression") &&
        init.id?.name === name;

      const usedBefore = named.some((o) => o.start < decl.start);
      const usedInTDZ =
        !selfNamed &&
        named.some(
          (o) => o.start < decl.end && o.start !== id.start && !o.inFunction,
        );
      if (usedBefore || usedInTDZ) return false;

      // a hoisted function using it could be called before the declaration
      for (const node of program.body) {
        const fn =
          node.type === "ExportNamedDeclaration" ||
          node.type === "ExportDefaultDeclaration"
            ? node.declaration
            : node;
        if (fn?.type !== "FunctionDeclaration" || !fn.id) continue;

        const fnId = fn.id;
        const usesName = named.some(
          (o) => o.start > fn.start && o.start < fn.end,
        );
        const calledBefore = occurrences.some(
          (o) =>
            o.name === fnId.name &&
            o.start < decl.start &&
            o.start !== fnId.start,
        );
        if (usesName && calledBefore) return false;
      }

      return true;
    }

    // `var x_default = <expression>` with an anonymous class or function
    // gets its name from the binding which `export default` would replace
    function defaultExpression(code: string, name: string, init: Expression) {
      const text = code.slice(init.start, init.end);

      if (init.type === "ClassExpression" && !init.id) {
        return text.replace(/^class\b/, `class ${name}`);
      }
      if (init.type === "FunctionExpression" && !init.id) {
        return text.replace(
          /^(async\s+)?function\s*(\*?)/,
          `$1function$2 ${name}`,
        );
      }
      // a named class or function expression would become a declaration
      // whose name could clash, and a sequence would be cut at its first comma
      if (
        init.type === "ClassExpression" ||
        init.type === "FunctionExpression" ||
        init.type === "SequenceExpression"
      ) {
        return `(${text})`;
      }
      return text;
    }

    function inlineExportEdits(code: string, program: Program): Edit[] {
      const declarations = topLevelDeclarations(program);
      const identifiers = [...occurrences(program)];
      const counts = countIdentifiers(identifiers);
      const inlined = new Set<Statement>();
      const edits = new Array<Edit>();

      for (const node of program.body) {
        if (
          node.type !== "ExportNamedDeclaration" ||
          node.source ||
          node.declaration ||
          node.specifiers.length === 0
        ) {
          continue;
        }

        const nodeEdits = new Array<Edit>();
        const remaining = new Array<string>();
        let defaultExport = "";

        for (const specifier of node.specifiers) {
          const { local, exported } = specifier;
          const text = code.slice(specifier.start, specifier.end);

          if (local.type !== "Identifier" || exported.type !== "Identifier") {
            remaining.push(text);
            continue;
          }

          const isDefault = exported.name === "default";
          const declaration = declarations.get(local.name);

          if (!declaration || inlined.has(declaration.node)) {
            if (isDefault) defaultExport = `export default ${local.name};`;
            else remaining.push(text);
            continue;
          }

          const { kind, node: decl } = declaration;

          if (exported.name === local.name) {
            nodeEdits.push(
              canUseLet(program, identifiers, decl, local.name)
                ? {
                    start: decl.start,
                    end: decl.start + "var".length,
                    text: "export let",
                  }
                : { start: decl.start, end: decl.start, text: "export " },
            );
          } else if (!isDefault) {
            // renaming the declaration would also require renaming its references
            remaining.push(text);
            continue;
          } else if (kind !== "variable") {
            nodeEdits.push({
              start: decl.start,
              end: decl.start,
              text: "export default ",
            });
          } else if (
            decl.type === "VariableDeclaration" &&
            decl.declarations[0]?.init &&
            // only the declarator and the export specifier reference it
            counts.get(local.name) === 2
          ) {
            const expression = defaultExpression(
              code,
              local.name,
              decl.declarations[0].init,
            );
            nodeEdits.push({
              start: decl.start,
              end: decl.end,
              text: `export default ${expression};`,
            });
          } else {
            // unlike the specifier this is not a live binding, but it is evaluated
            // last so it only differs if the binding is reassigned asynchronously
            defaultExport = `export default ${local.name};`;
            continue;
          }

          inlined.add(decl);
        }

        if (nodeEdits.length === 0 && !defaultExport) continue;

        const statements = [
          remaining.length > 0 ? `export { ${remaining.join(", ")} };` : "",
          defaultExport,
        ];

        edits.push(...nodeEdits, {
          start: node.start,
          end: node.end,
          text: statements.filter(Boolean).join("\n"),
        });
      }

      return edits;
    }

    const edits = inlineExportEdits(code, this.parse(code));
    if (edits.length === 0) return null;

    return edits
      .sort((a, b) => b.start - a.start)
      .reduce(
        (code, { start, end, text }) =>
          code.slice(0, start) + text + code.slice(end),
        code,
      );
  },
};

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

const base = {
  tsconfig: "tsconfig.json",
  external: /^resource:|^(gi|gettext|system|console|cairo)$/,
  plugins: [versionlessGiImports, inlineExports],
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
    propertyReadSideEffects: false,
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

export { base, defineConfig };
