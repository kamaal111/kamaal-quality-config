export function pluginRules(namespace: string, ruleNames: string[]) {
  return Object.fromEntries(ruleNames.map(ruleName => [`${namespace}/${ruleName}`, 'error'] as const));
}
