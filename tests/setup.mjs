// Lets plain `node` run the app's TypeScript modules: resolves the `@/` alias from tsconfig.json
// and marks project .ts files as ES modules (package.json can't say "type": "module",
// metro.config.js relies on require).
import { existsSync, statSync } from 'node:fs';
import { registerHooks } from 'node:module';

const root = new URL('../', import.meta.url).href;

function resolveAlias(specifier) {
    const base = new URL(specifier.slice(2), root).href;
    return [base, `${base}.ts`, `${base}.tsx`].find((candidate) => {
        const url = new URL(candidate);
        return existsSync(url) && statSync(url).isFile();
    });
}

registerHooks({
    resolve(specifier, context, nextResolve) {
        const aliased = specifier.startsWith('@/') ? resolveAlias(specifier) : undefined;
        const result = nextResolve(aliased ?? specifier, context);
        const isProjectTs =
            result.url.startsWith(root) && !result.url.includes('/node_modules/') && result.url.endsWith('.ts');
        return isProjectTs ? { ...result, format: 'module-typescript' } : result;
    },
});
