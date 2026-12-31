import type { Scope } from '@oxlint/plugins';

export function findDefinition(scope: Scope, name: string) {
  let current: Scope | null = scope;

  while (current) {
    const variable = current.set.get(name);

    if (variable) {
      return variable.defs[0];
    }

    current = current.upper;
  }

  return undefined;
}
