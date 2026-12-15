import type { Rule, Scope } from "eslint";

// TODO: once we can satisfy reviewers:
// - clean this up (this module is mostly Claude)
// - move transform related code to upstream Gnim

type VariableDeclaration = Extract<Rule.Node, { type: "VariableDeclaration" }>;
type Identifier = Scope.Reference["identifier"];

type Declaration = {
  kind: "function" | "class" | "variable";
  node: Rule.Node;
};

function findDeclaration(variable: Scope.Variable): Declaration | null {
  const [def, ...rest] = variable.defs;
  if (!def || rest.length > 0) return null;

  if (
    (def.type === "FunctionName" || def.type === "ClassName") &&
    (def.node as Rule.Node).parent?.type === "Program"
  ) {
    return {
      kind: def.type === "FunctionName" ? "function" : "class",
      node: def.node as Rule.Node,
    };
  }

  // a declaration with multiple declarators would export all of them
  if (
    def.type === "Variable" &&
    def.parent?.type === "VariableDeclaration" &&
    (def.parent as Rule.Node).parent?.type === "Program" &&
    def.parent.declarations.length === 1
  ) {
    return { kind: "variable", node: def.parent as Rule.Node };
  }

  return null;
}

// `const x_default = <expression>` that is only read by the export
function isDefaultAlias(
  variable: Scope.Variable,
  declaration: Rule.Node,
  exported: Identifier,
) {
  const { kind, declarations } = declaration as VariableDeclaration;
  return (
    kind === "const" &&
    declarations[0]?.init != null &&
    variable.references.every((ref) => ref.init || ref.identifier === exported)
  );
}

const inlineExports: Rule.RuleModule = {
  meta: {
    type: "layout",
    fixable: "code",
    schema: [],
    messages: {
      inline: "Move the export onto the declaration.",
    },
  },
  create(context) {
    const { sourceCode } = context;

    return {
      ExportNamedDeclaration(node) {
        if (node.source || node.declaration || node.specifiers.length === 0) {
          return;
        }

        const scope = sourceCode.getScope(node);
        const inlined = new Set<Rule.Node>();
        const edits: Array<(fixer: Rule.RuleFixer) => Rule.Fix> = [];
        const remaining: string[] = [];

        for (const specifier of node.specifiers) {
          const { local, exported } = specifier;
          const text = sourceCode.getText(specifier);

          if (local.type !== "Identifier" || exported.type !== "Identifier") {
            remaining.push(text);
            continue;
          }

          const variable = scope.set.get(local.name);
          const declaration = variable && findDeclaration(variable);

          if (!declaration || inlined.has(declaration.node)) {
            remaining.push(text);
            continue;
          }

          const { node: decl } = declaration;

          if (exported.name === local.name) {
            edits.push((fixer) => fixer.insertTextBefore(decl, "export "));
          } else if (exported.name !== "default") {
            // renaming the declaration would also require renaming its references
            remaining.push(text);
            continue;
          } else if (declaration.kind !== "variable") {
            edits.push((fixer) =>
              fixer.insertTextBefore(decl, "export default "),
            );
          } else if (isDefaultAlias(variable, decl, local)) {
            const init = (decl as VariableDeclaration).declarations[0]!.init!;
            // a named class or function expression would become a declaration
            // whose name could clash, and a sequence would be cut at its first comma
            const expression =
              init.type === "ClassExpression" ||
              init.type === "FunctionExpression" ||
              init.type === "SequenceExpression"
                ? `(${sourceCode.getText(init)})`
                : sourceCode.getText(init);

            edits.push((fixer) =>
              fixer.replaceText(decl, `export default ${expression};`),
            );
          } else {
            // renaming the declaration would also require renaming its references
            remaining.push(text);
            continue;
          }

          inlined.add(declaration.node);
        }

        if (edits.length === 0) return;

        context.report({
          node,
          messageId: "inline",
          *fix(fixer) {
            for (const edit of edits) {
              yield edit(fixer);
            }

            yield remaining.length > 0
              ? fixer.replaceText(node, `export { ${remaining.join(", ")} };`)
              : fixer.remove(node);
          },
        });
      },
    };
  },
};

export default inlineExports;
