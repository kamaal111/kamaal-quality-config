import cloudflare from '@cloudflare/oxlint-config';

// Resolve file URLs in the installed package, never on the machine that builds the JSON.
export default async function loadPlugin(name: string): Promise<object> {
  const plugin = cloudflare.jsPlugins?.find(entry => typeof entry !== 'string' && entry.name === name);
  if (!plugin || typeof plugin === 'string') {
    throw new Error(`Missing Cloudflare plugin: ${name}`);
  }
  const module: unknown = await import(plugin.specifier);
  if (
    !module ||
    typeof module !== 'object' ||
    !('default' in module) ||
    !module.default ||
    typeof module.default !== 'object' ||
    !('rules' in module.default)
  ) {
    throw new Error(`Invalid Cloudflare plugin: ${name}`);
  }
  return module.default;
}
