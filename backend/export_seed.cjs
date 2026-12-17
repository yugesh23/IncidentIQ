const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");

// Use our isolated TypeScript installation.
const ts = require("./.seed-tools/node_modules/typescript");

const root = path.resolve(__dirname, "..");

const originalResolve = Module._resolveFilename;

Module._resolveFilename = function (request, ...args) {
    if (request.startsWith("@/")) {
        request = path.join(root, "src", request.slice(2));
    }

    return originalResolve.call(this, request, ...args);
};

require.extensions[".ts"] = function (module, filename) {
    const source = fs.readFileSync(filename, "utf8");

    const compiled = ts.transpileModule(source, {
        compilerOptions: {
            module: ts.ModuleKind.CommonJS,
            target: ts.ScriptTarget.ES2022,
            esModuleInterop: true
        }
    });

    module._compile(compiled.outputText, filename);
};

const {
    createSeedState
} = require("../src/services/api/storage.ts");

const simulator = require("../src/data/simulatorData.ts");

const seed = createSeedState();

const scenarios = Object.values(simulator).find(
    value =>
        Array.isArray(value) &&
        value.length > 0 &&
        value.every(
            item => item && item.id && Array.isArray(item.baseLogs)
        )
) || [];

const configuration = {
    services: seed.services,
    playbooks: seed.playbooks,
    integrations: seed.integrations,
    settings: seed.settings,
    demoLab: seed.demoLab,
    scenarios
};

const outputPath = path.join(
    __dirname,
    "seed_data.json"
);

fs.writeFileSync(
    outputPath,
    JSON.stringify(configuration, null, 2),
    "utf8"
);

console.log("==================================");
console.log("IncidentIQ Configuration Export");
console.log("==================================");
console.log("Configuration exported successfully");
console.log("Services:", configuration.services.length);
console.log("Playbooks:", configuration.playbooks.length);
console.log("Integrations:", configuration.integrations.length);
console.log("Simulator scenarios:", configuration.scenarios.length);
console.log("Output:", outputPath);

if (scenarios.length === 0) {
    console.warn(
        "Warning: No simulator scenarios were detected."
    );
}