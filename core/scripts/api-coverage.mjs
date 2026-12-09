#!/usr/bin/env node
// api-coverage.mjs — Inventario de EVIDENCIA estática de tests sobre la API pública.
//
// Fuente normativa: api/public-api.json. Salida: api/public-api-coverage.json (schema v2).
// Clasifica cada símbolo runtime con los niveles de scripts/lib/api-evidence.mjs
// (none < textual-reference < imported < invoked < asserted) mediante AST de TypeScript.
//
// NO es cobertura de ejecución. La ejecución la acredita `npm test`; la cobertura
// dinámica, `npm run test:coverage` (V8, umbrales en vitest.config.ts).
//
// Modos:
//   (por defecto) escribe el inventario.
//   --check       informativo: NO falla por símbolos sin evidencia directa. Falla solo si
//                 (1) el inventario en disco no coincide con el regenerado (editado a mano
//                 o desactualizado), o (2) los totales no cuadran con el snapshot.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { analyzeFile, mergeEvidence, rank, LEVELS } from "./lib/api-evidence.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const RUNTIME_KINDS = new Set(["function", "const", "class", "enum"]);
export const TEST_EXTENSIONS = new Set([".ts", ".tsx", ".js", ".jsx", ".mts", ".mjs"]);
const EXCLUDED_DIRS = new Set(["__fixtures__", "fixtures", "__mocks__", "__snapshots__", "node_modules"]);

/** Convierte los globs `include` de vitest.config.ts en expresiones regulares. */
export function readVitestInclude(configSource) {
  const m = configSource.match(/include:\s*\[([^\]]*)\]/);
  if (!m) throw new Error("No se encontró test.include en vitest.config.ts");
  return [...m[1].matchAll(/"([^"]+)"/g)].map(([, g]) => {
    let re = "";
    for (let i = 0; i < g.length; i++) {
      if (g.startsWith("**/", i)) { re += "(?:.*/)?"; i += 2; }
      else if (g[i] === "*") re += "[^/]*";
      else re += g[i].replace(/[.+?^${}()|[\]\\]/g, "\\$&");
    }
    return new RegExp(`^${re}$`);
  });
}

export function findTestFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) { if (!EXCLUDED_DIRS.has(e.name)) out.push(...findTestFiles(full)); }
    else if (e.isFile() && TEST_EXTENSIONS.has(path.extname(e.name)) && !e.name.endsWith(".d.ts")) out.push(full);
  }
  return out.sort();
}

export function buildReport({ coreRoot, snapshot, includeRegexps }) {
  const report = {
    schemaVersion: 2,
    version: 2,
    generatedAt: null,
    methodology: {
      kind: "static-ast-evidence",
      levels: LEVELS,
      description:
        "Evidencia estática (AST de TypeScript) de que los tests de cada paquete referencian, importan, invocan y afirman sobre cada símbolo runtime. No demuestra que el test se ejecute ni que pase, ni mide líneas ejecutadas. Ejecución: `npm test`. Cobertura dinámica: `npm run test:coverage` (V8).",
      executableTests: "Archivos que cumplen test.include de vitest.config.ts. El resto (helpers, otras extensiones) se inventaría pero no acredita evidencia.",
      disabledTests: "Evidencia dentro de it.skip/it.todo/describe.skip/xit se registra en disabledEvidence y no acredita nivel.",
      limitations: [
        "Sin resolución de tipos: un identificador local que sombree una binding importada puede contarse como uso.",
        "La vinculación assertion↔invocación sigue asignaciones dentro del mismo test (2 saltos); flujos más complejos (callbacks, closures, helpers) pueden quedar como 'invoked'.",
        "La evidencia indirecta (un símbolo ejercido a través de otro) no se detecta: queda como 'none' o 'textual-reference' y requiere revisión manual.",
        "Solo se analizan los tests del propio paquete (packages/<pkg>/tests).",
      ],
    },
    deprecatedFields: {
      "packages.*.tested": "Alias histórico de referencedInTests (referencia estática, NO ejecución).",
      "packages.*.untested": "Alias histórico de unreferenced.",
      "packages.*.untestedJustified": "Conservado vacío; ya no existe lista de justificaciones.",
      "totals.runtimeTested": "Alias histórico de totals.referencedInTests.",
      "totals.runtimeUntested": "Alias histórico de totals.unreferenced.",
      "totals.runtimeUntestedJustified": "Siempre 0; conservado por compatibilidad.",
      "totals.runtimeCoveragePct": "Alias histórico de totals.testReferencePct. Porcentaje de referencia ESTÁTICA, no cobertura de ejecución.",
    },
    totals: {},
    packages: {},
  };

  for (const [pkg, exports] of Object.entries(snapshot.packages)) {
    const testDir = path.join(coreRoot, "packages", pkg, "tests");
    const files = findTestFiles(testDir);
    const runtimeSyms = new Set(Object.entries(exports).filter(([, k]) => RUNTIME_KINDS.has(k)).map(([s]) => s));
    const isPublicModule = (spec) =>
      spec === `@pelayo2010/${pkg}` || spec.startsWith(`@pelayo2010/${pkg}/`) || /^\.\.?\/(?:.*\/)?src(?:\/|$)/.test(spec);
    const perFile = files.map((full) => {
      const rel = path.relative(coreRoot, full).split(path.sep).join("/");
      const executable = includeRegexps.some((r) => r.test(rel));
      return { file: rel, executable, evidence: analyzeFile(fs.readFileSync(full, "utf8"), full, runtimeSyms, isPublicModule) };
    });
    const merged = mergeEvidence(perFile);

    const entry = {
      testFiles: perFile.map(({ file, executable }) => ({ file, executable })),
      referencedInTests: [],
      unreferenced: [],
      typeOnly: [],
      evidenceBreakdown: { asserted: [], invoked: [], imported: [], "textual-reference": [], none: [] },
      disabledEvidence: [],
      symbols: {},
      totals: {},
      tested: [],
      untested: [],
      untestedJustified: [],
    };
    for (const [symbol, kind] of Object.entries(exports)) {
      if (!RUNTIME_KINDS.has(kind)) { entry.typeOnly.push(symbol); continue; }
      const ev = merged.get(symbol) ?? { level: "none", disabledLevel: "none", files: [] };
      entry.evidenceBreakdown[ev.level].push(symbol);
      if (rank(ev.disabledLevel) > rank(ev.level)) entry.disabledEvidence.push({ symbol, level: ev.disabledLevel });
      const status = ev.level === "asserted" ? "asserted" : ev.level === "none" ? "no-direct-evidence" : "needs-manual-review";
      entry.symbols[symbol] = {
        kind,
        level: ev.level,
        textualReference: rank(ev.level) >= 1,
        imported: rank(ev.level) >= 2,
        invoked: rank(ev.level) >= 3,
        asserted: rank(ev.level) >= 4,
        status,
        files: [...new Set(ev.files)].sort(),
      };
      if (ev.level === "none") { entry.unreferenced.push(symbol); entry.untested.push(symbol); }
      else { entry.referencedInTests.push(symbol); entry.tested.push(symbol); }
    }
    entry.totals = {
      runtime: runtimeSyms.size,
      typeOnly: entry.typeOnly.length,
      referencedInTests: entry.referencedInTests.length,
      unreferenced: entry.unreferenced.length,
      ...Object.fromEntries(Object.entries(entry.evidenceBreakdown).map(([k, v]) => [k, v.length])),
      testFiles: files.length,
      executableTestFiles: perFile.filter((f) => f.executable).length,
    };
    report.packages[pkg] = entry;
  }

  const sum = (f) => Object.values(report.packages).reduce((n, e) => n + f(e), 0);
  const t = {
    packages: Object.keys(report.packages).length,
    symbols: sum((e) => e.totals.runtime + e.totals.typeOnly),
    runtime: sum((e) => e.totals.runtime),
    typeOnly: sum((e) => e.totals.typeOnly),
    referencedInTests: sum((e) => e.totals.referencedInTests),
    unreferenced: sum((e) => e.totals.unreferenced),
    breakdown: Object.fromEntries(LEVELS.slice().reverse().map((l) => [l, sum((e) => e.totals[l])])),
    disabledEvidence: sum((e) => e.disabledEvidence.length),
    testFiles: sum((e) => e.totals.testFiles),
    executableTestFiles: sum((e) => e.totals.executableTestFiles),
  };
  t.testReferencePct = t.runtime ? Number(((t.referencedInTests / t.runtime) * 100).toFixed(2)) : 0;
  t.assertedPct = t.runtime ? Number(((t.breakdown.asserted / t.runtime) * 100).toFixed(2)) : 0;
  // Alias obsoletos (ver deprecatedFields).
  t.runtimeTested = t.referencedInTests;
  t.runtimeUntested = t.unreferenced;
  t.runtimeUntestedJustified = 0;
  t.runtimeCoveragePct = t.testReferencePct;
  report.totals = t;
  return report;
}

/** Invariantes aritméticas del informe frente al snapshot. Devuelve errores. */
export function checkInvariants(report, snapshot) {
  const errs = [];
  const snapSymbols = Object.values(snapshot.packages).reduce((n, e) => n + Object.keys(e).length, 0);
  const t = report.totals;
  if (t.packages !== Object.keys(snapshot.packages).length) errs.push("packages ≠ snapshot");
  if (t.symbols !== snapSymbols) errs.push(`symbols ${t.symbols} ≠ snapshot ${snapSymbols}`);
  if (t.runtime + t.typeOnly !== t.symbols) errs.push("runtime + typeOnly ≠ symbols");
  if (t.referencedInTests + t.unreferenced !== t.runtime) errs.push("referenced + unreferenced ≠ runtime");
  if (Object.values(t.breakdown).reduce((a, b) => a + b, 0) !== t.runtime) errs.push("breakdown ≠ runtime");
  return errs;
}

const stable = (r) => JSON.stringify({ ...r, generatedAt: null });

function main() {
  const mode = process.argv.includes("--check") ? "check" : "write";
  const snapshot = JSON.parse(fs.readFileSync(path.join(root, "api/public-api.json"), "utf8"));
  const includeRegexps = readVitestInclude(fs.readFileSync(path.join(root, "vitest.config.ts"), "utf8"));
  const outFile = path.join(root, "api/public-api-coverage.json");
  const report = buildReport({ coreRoot: root, snapshot, includeRegexps });
  const errs = checkInvariants(report, snapshot);
  const t = report.totals;
  console.log(
    `API pública: ${t.packages} paquetes · ${t.symbols} símbolos (runtime ${t.runtime}, sólo-tipos ${t.typeOnly})\n` +
      `Evidencia estática runtime: asserted ${t.breakdown.asserted} · invoked ${t.breakdown.invoked} · ` +
      `imported ${t.breakdown.imported} · textual ${t.breakdown["textual-reference"]} · none ${t.breakdown.none}\n` +
      `Tests: ${t.testFiles} archivos (${t.executableTestFiles} ejecutables según vitest) · evidencia en tests deshabilitados: ${t.disabledEvidence}\n` +
      `Nota: métrica estática; la cobertura de ejecución es la de \`npm run test:coverage\`.`,
  );
  if (errs.length) { console.error("Invariantes rotas:\n  - " + errs.join("\n  - ")); process.exit(1); }
  if (mode === "write") {
    report.generatedAt = new Date().toISOString();
    fs.writeFileSync(outFile, JSON.stringify(report, null, 2) + "\n");
    console.log("Inventario escrito en api/public-api-coverage.json (schema v2)");
    return;
  }
  const onDisk = fs.existsSync(outFile) ? JSON.parse(fs.readFileSync(outFile, "utf8")) : null;
  if (!onDisk || stable(onDisk) !== stable(report)) {
    console.error("api/public-api-coverage.json no coincide con el regenerado. Ejecuta `npm run api:coverage`.");
    process.exit(1);
  }
  console.log("OK: el inventario en disco coincide con el regenerado.");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
