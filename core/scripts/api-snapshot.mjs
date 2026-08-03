#!/usr/bin/env node
// Snapshot de la API pública de los 21 paquetes (P0-3 · API stability).
// Genera/verifica core/api/public-api.json a partir de los símbolos exportados
// por `packages/<pkg>/src/index.ts` usando el compilador de TypeScript.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const packagesDir = path.join(root, "packages");
const snapshotFile = path.join(root, "api", "public-api.json");

const mode = process.argv.includes("--write") ? "write" : "check";

const packages = fs
  .readdirSync(packagesDir)
  .filter((name) => fs.existsSync(path.join(packagesDir, name, "src/index.ts")))
  .sort();

const entryPoints = packages.map((name) => path.join(packagesDir, name, "src/index.ts"));

const program = ts.createProgram(entryPoints, {
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  strict: true,
  skipLibCheck: true,
  noEmit: true,
  paths: Object.fromEntries(
    packages.map((name) => [`@pelayo2010/${name}`, [`packages/${name}/src/index.ts`]]),
  ),
  baseUrl: root,
});
const checker = program.getTypeChecker();

function kindOf(symbol) {
  const f = symbol.getFlags();
  if (f & ts.SymbolFlags.Alias) return kindOf(checker.getAliasedSymbol(symbol));
  if (f & ts.SymbolFlags.Class) return "class";
  if (f & ts.SymbolFlags.Interface) return "interface";
  if (f & ts.SymbolFlags.TypeAlias) return "type";
  if (f & ts.SymbolFlags.Enum) return "enum";
  if (f & ts.SymbolFlags.Function) return "function";
  if (f & ts.SymbolFlags.Variable) return "const";
  if (f & ts.SymbolFlags.Namespace) return "namespace";
  return "unknown";
}

const api = {};
for (const name of packages) {
  const sourceFile = program.getSourceFile(path.join(packagesDir, name, "src/index.ts"));
  if (!sourceFile) throw new Error(`No se pudo cargar el entrypoint de ${name}`);
  const moduleSymbol = checker.getSymbolAtLocation(sourceFile);
  const exports = moduleSymbol ? checker.getExportsOfModule(moduleSymbol) : [];
  api[name] = Object.fromEntries(
    exports
      .map((symbol) => [symbol.getName(), kindOf(symbol)])
      .sort(([a], [b]) => (a < b ? -1 : 1)),
  );
}

const serialized = JSON.stringify(
  { version: 1, generatedFrom: "packages/*/src/index.ts", packages: api },
  null,
  2,
) + "\n";

if (mode === "write") {
  fs.mkdirSync(path.dirname(snapshotFile), { recursive: true });
  fs.writeFileSync(snapshotFile, serialized);
  const total = Object.values(api).reduce((n, e) => n + Object.keys(e).length, 0);
  console.log(`API snapshot escrito: ${packages.length} paquetes, ${total} símbolos.`);
  process.exit(0);
}

if (!fs.existsSync(snapshotFile)) {
  console.error("No existe api/public-api.json. Ejecuta `npm run api:snapshot`.");
  process.exit(1);
}

const previous = JSON.parse(fs.readFileSync(snapshotFile, "utf8")).packages;
const problems = [];
for (const name of new Set([...Object.keys(previous), ...Object.keys(api)])) {
  const before = previous[name] ?? {};
  const after = api[name] ?? {};
  for (const symbol of Object.keys(before)) {
    if (!(symbol in after)) problems.push(`${name}: export ELIMINADO \`${symbol}\``);
    else if (before[symbol] !== after[symbol])
      problems.push(`${name}: \`${symbol}\` cambió de ${before[symbol]} a ${after[symbol]}`);
  }
  for (const symbol of Object.keys(after)) {
    if (!(symbol in before)) problems.push(`${name}: export AÑADIDO \`${symbol}\``);
  }
}

if (problems.length > 0) {
  console.error("La API pública difiere del snapshot congelado:\n");
  for (const p of problems) console.error(`  - ${p}`);
  console.error("\nSi el cambio es intencionado: `npm run api:snapshot` + changeset.");
  process.exit(1);
}
console.log(`API pública OK: coincide con el snapshot (${packages.length} paquetes).`);
