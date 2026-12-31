import type { CreateRule, ESTree } from '@oxlint/plugins';

const oneExportedClass = {
  meta: { type: 'problem', messages: { split: 'Move this exported class to its own file.' } },
  create(context) {
    return {
      Program(program) {
        const names = new Set<string>();
        const classes: ESTree.Class[] = [];

        for (const statement of program.body) {
          if (statement.type === 'ClassDeclaration') {
            classes.push(statement);
          }

          if (statement.type === 'ExportNamedDeclaration' && !statement.source) {
            for (const specifier of statement.specifiers) {
              if (specifier.local.type === 'Identifier') {
                names.add(specifier.local.name);
              }
            }
          }

          if (statement.type === 'ExportDefaultDeclaration' || statement.type === 'ExportNamedDeclaration') {
            const declaration = statement.declaration;

            if (declaration?.type === 'ClassDeclaration') {
              classes.push(declaration);

              if (declaration.id) {
                names.add(declaration.id.name);
              }
            } else if (declaration?.type === 'Identifier') {
              names.add(declaration.name);
            }
          }
        }

        let found = false;

        for (const declaration of classes) {
          if (declaration.id && !names.has(declaration.id.name)) {
            continue;
          }

          if (found) {
            context.report({ node: declaration.id ?? declaration, messageId: 'split' });
          }

          found = true;
        }
      },
    };
  },
} satisfies CreateRule;

export default { meta: { name: 'kamaal-classes' }, rules: { 'one-exported-class': oneExportedClass } };
