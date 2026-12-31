import fs from 'node:fs';
import path from 'node:path';

import type { CreateRule, ESTree } from '@oxlint/plugins';

function packageRoot(directory: string): string | undefined {
  let current = directory;

  while (true) {
    if (fs.existsSync(path.join(current, 'package.json'))) {
      return current;
    }

    const parent = path.dirname(current);

    if (parent === current) {
      return undefined;
    }

    current = parent;
  }
}

function isInternal(filename: string, source: string) {
  if (!source.startsWith('./') && !source.startsWith('../')) {
    return false;
  }

  const directory = path.dirname(path.resolve(filename));
  const root = packageRoot(directory);
  const target = path.resolve(directory, source);
  const folder = fs.statSync(target, { throwIfNoEntry: false })?.isDirectory() ? target : path.dirname(target);

  return root !== undefined && root === packageRoot(folder);
}

function analyze(program: ESTree.Program) {
  const imports = new Map<string, string>();

  for (const statement of program.body) {
    if (statement.type === 'ImportDeclaration') {
      for (const binding of statement.specifiers) {
        imports.set(binding.local.name, statement.source.value);
      }
    }
  }

  const exportsList = [];

  for (const node of program.body) {
    switch (node.type) {
      case 'ExportAllDeclaration':
        exportsList.push({ node, source: node.source.value });
        break;
      case 'ExportNamedDeclaration':
        if (node.source) {
          exportsList.push({ node, source: node.source.value });
        } else if (node.declaration) {
          exportsList.push({ node, source: undefined });
        } else {
          for (const binding of node.specifiers) {
            const local = binding.local;
            exportsList.push({ node, source: local.type === 'Identifier' ? imports.get(local.name) : undefined });
          }
        }

        break;
      case 'TSExportAssignment':
      case 'ExportDefaultDeclaration': {
        const value = node.type === 'TSExportAssignment' ? node.expression : node.declaration;
        exportsList.push({ node, source: value.type === 'Identifier' ? imports.get(value.name) : undefined });
        break;
      }
    }
  }

  return exportsList;
}

const external = {
  meta: { type: 'problem', messages: { external: 'Only re-export relative modules within the same package.' } },
  create(context) {
    return {
      Program(program) {
        for (const { node, source } of analyze(program)) {
          if (source !== undefined && !isInternal(context.filename, source)) {
            context.report({ node, messageId: 'external' });
          }
        }
      },
    };
  },
} satisfies CreateRule;

const mixed = {
  meta: {
    type: 'problem',
    messages: { mixed: 'Move local exports into a separate module and re-export them from the barrel.' },
  },
  create(context) {
    return {
      Program(program) {
        let forwarded: boolean | undefined;

        for (const { node, source } of analyze(program)) {
          const current = source !== undefined;

          if (forwarded !== undefined && forwarded !== current) {
            context.report({ node, messageId: 'mixed' });

            return;
          }

          forwarded = current;
        }
      },
    };
  },
} satisfies CreateRule;

export default {
  meta: { name: 'kamaal-exports' },
  rules: { 'no-external-reexports': external, 'no-mixed-reexports': mixed },
};
