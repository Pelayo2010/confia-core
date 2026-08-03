#!/usr/bin/env node
// P0-4 · Validación de manifiestos: impide publicar paquetes con metadatos
// incompletos, versiones flotantes o restos de configuración privada.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const packagesDir = path.join(root, "packages");
const REPO = "https://github.com/Pelayo2010/confia-core";
const errors = [];
const names = fs.readdirSync(packagesDir).sort();
const versions = new Set();

for (const dir of names) {
  const file = path.join(packagesDir, dir, "package.json");
  const p = JSON.parse(fs.readFileSync(file, "utf8"));
  const fail = (msg) => errors.push(`${p.name ?? dir}: ${msg}`);

  if (p.name !== `@pelayo2010/${dir}`) fail(`name debe ser @pelayo2010/${dir}`);
  if (!/^\d+\.\d+\.\d+$/.test(p.version ?? "")) fail("version debe ser semver exacta");
  versions.add(p.version);
  if (p.private) fail('no debe declarar "private": true');
  if (p.license !== "Apache-2.0") fail("license debe ser Apache-2.0");
  if (p.type !== "module") fail('type debe ser "module"');
  if (p.engines?.node !== ">=20") fail('engines.node debe ser ">=20"');
  if (p.sideEffects !== false) fail("sideEffects debe ser false");
  if (!p.description) fail("falta description");
  if (!Array.isArray(p.keywords) || p.keywords.length < 2) fail("keywords insuficientes");
  if (p.repository?.type !== "git" || p.repository?.url !== `git+${REPO}.git`)
    fail("repository incorrecto");
  if (p.repository?.directory !== `core/packages/${dir}`) fail("repository.directory incorrecto");
  if (p.bugs?.url !== `${REPO}/issues`) fail("bugs.url incorrecto");
  if (typeof p.homepage !== "string" || !p.homepage.startsWith(REPO)) fail("homepage incorrecto");
  if (p.publishConfig?.access !== "public") fail("publishConfig.access debe ser public");
  if (p.publishConfig?.registry !== "https://registry.npmjs.org")
    fail("publishConfig.registry debe ser npmjs");
  if (p.types !== "./dist/index.d.ts") fail("types debe apuntar a ./dist/index.d.ts");
  if (p.exports?.["."]?.import !== "./dist/index.js") fail("exports['.'].import incorrecto");
  if (p.exports?.["."]?.types !== "./dist/index.d.ts") fail("exports['.'].types incorrecto");
  for (const entry of ["dist", "!dist/**/*.map", "README.md", "CHANGELOG.md", "LICENSE", "NOTICE"]) {
    if (!p.files?.includes(entry)) fail(`files debe incluir "${entry}"`);
  }
  for (const [dep, range] of Object.entries(p.dependencies ?? {})) {
    if (!dep.startsWith("@pelayo2010/")) fail(`dependencia de terceros no permitida: ${dep}`);
    if (!/^\d+\.\d+\.\d+$/.test(range)) fail(`dependencia ${dep} con rango flotante "${range}"`);
  }
  if (p.peerDependencies) fail("no se permiten peerDependencies");
  if (p.scripts?.test?.startsWith("echo")) fail("script test es un falso positivo (echo)");
  if (!p.scripts?.test?.includes("vitest")) fail("script test debe ejecutar vitest");
  if (!p.scripts?.build) fail("falta script build");
  for (const asset of ["README.md", "CHANGELOG.md", "LICENSE", "NOTICE"]) {
    if (!fs.existsSync(path.join(packagesDir, dir, asset))) fail(`falta el fichero ${asset}`);
  }
  const readme = path.join(packagesDir, dir, "README.md");
  if (fs.existsSync(readme) && fs.readFileSync(readme, "utf8").trim().length < 400)
    fail("README demasiado breve (< 400 caracteres)");
  if (!fs.existsSync(path.join(packagesDir, dir, "tests"))) fail("no tiene carpeta tests/");
}

if (versions.size !== 1) errors.push(`lockstep roto (ADR-007): versiones ${[...versions].join(", ")}`);

if (errors.length > 0) {
  console.error(`Manifiestos inválidos (${errors.length} problemas):\n`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(`Manifiestos OK: ${names.length} paquetes, versión lockstep ${[...versions][0]}.`);
