// Lets plain `node` (20+) load the app's .ts sources: transpiles them in memory with the
// project's own `typescript` and resolves the `@/` alias from tsconfig.json.
const fs = require('fs');
const Module = require('module');
const path = require('path');
const ts = require('typescript');

const root = path.dirname(require.resolve('../package.json'));

const resolveFilename = Module._resolveFilename;
Module._resolveFilename = function (request, ...rest) {
    const mapped = request.startsWith('@/') ? path.join(root, request.slice(2)) : request;
    return resolveFilename.call(this, mapped, ...rest);
};

Module._extensions['.ts'] = function (module, filename) {
    const { outputText } = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
        fileName: filename,
        compilerOptions: {
            module: ts.ModuleKind.CommonJS,
            target: ts.ScriptTarget.ES2020,
            esModuleInterop: true,
        },
    });
    module._compile(outputText, filename);
};
