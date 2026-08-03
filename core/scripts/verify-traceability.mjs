#!/usr/bin/env node
// A-1/A-2 · Trazabilidad commit -> tag -> workflow -> artefacto -> paquete.
//
// Gate obligatorio del workflow de release. Verifica localmente, ANTES de
// publicar, que la versión que se va a subir es trazable de forma inequívoca:
//   1. lockstep: los 21 package.json comparten versión exacta (ADR-007),
//   2. el tag que dispara la publicación es `core-v<versión>`,
//   3. el commit publicado es el que apunta el tag,
//   4. cada paquete tiene una entrada de CHANGELOG para esa versión,
//   5. no quedan changesets sin consumir,
//   6. el workflow de release existe y declara provenance + id-token.
//
// Uso:
//   node scripts/verify-traceability.mjs
//   node scripts/verify-traceability.mjs --tag core-v1.0.0 --commit <sha> --json out.json
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = path.resolve(root, "..");
const packagesDir = path.join(root, "packages");

const arg = (name, fallback = undefined) => {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? fallback : process.argv[i + 1];
};
const git = (args) => {
  try {
    return execFileSync("git", args, { cwd: repoRoot, encoding: "utf8" }).trim();
  } catch {
    return null;
  }
};

const names = fs.readdirSync(packagesDir).sort();
const errors = [];
const versions = new Set();

for (const name of names) {
  const p = JSON.parse(fs.readFileSync(path.join(packagesDir, name, "package.json"), "utf8"));
  versions.add(p.version);
}
if (versions.size !== 1) errors.push(`lockstep roto (ADR-007): ${[...versions].join(", ")}`);
const version = [...versions][0];

// CHANGELOG por paquete.
for (const name of names) {
  const file = path.join(packagesDir, name, "CHANGELOG.md");
  if (!fs.existsSync(file)) {
    errors.push(`@pelayo2010/${name}: falta CHANGELOG.md`);
    continue;
  }
  const text = fs.readFileSync(file, "utf8");
  if (!new RegExp(`^##\\s+${version.replace(/\./g, "\\.")}\\s*$`, "m").test(text))
    errors.push(`@pelayo2010/${name}: CHANGELOG sin entrada "## ${version}"`);
}

// Changesets pendientes: publicar con changesets sin consumir rompe el CHANGELOG.
const changesetDir = path.join(root, ".changeset");
const pending = fs.existsSync(changesetDir)
  ? fs.readdirSync(changesetDir).filter((f) => f.endsWith(".md") && f !== "README.md")
  : [];
if (pending.length > 0)
  errors.push(`changesets sin consumir antes de publicar: ${pending.join(", ")}`);

// Tag y commit.
const tag = arg("tag", process.env["GITHUB_REF_NAME"]);
const commit = arg("commit", process.env["GITHUB_SHA"] ?? git(["rev-parse", "HEAD"]));
const expectedTag = `core-v${version}`;
if (tag) {
  if (tag !== expectedTag) errors.push(`tag "${tag}" != "${expectedTag}" (versión de los manifiestos)`);
  const tagCommit = git(["rev-list", "-n", "1", tag]);
  if (tagCommit && commit && tagCommit !== commit)
    errors.push(`el tag ${tag} apunta a ${tagCommit}, no al commit publicado ${commit}`);
} else {
  console.warn(`AVISO: sin tag en el contexto; se espera ${expectedTag} al publicar.`);
}

// Workflow de release con provenance.
const wf = path.join(repoRoot, ".github/workflows/core-release.yml");
if (!fs.existsSync(wf)) errors.push("falta .github/workflows/core-release.yml");
else {
  const text = fs.readFileSync(wf, "utf8");
  for (const needle of ["id-token: write", "--provenance", "verify-provenance.mjs"]) {
    if (!text.includes(needle)) errors.push(`core-release.yml no declara "${needle}"`);
  }
}

const evidence = {
  version,
  tag: tag ?? expectedTag,
  commit,
  packages: names.map((n) => `@pelayo2010/${n}`),
  changelogEntries: names.length,
  pendingChangesets: pending,
  verifiedAt: new Date().toISOString(),
};
const jsonOut = arg("json");
if (jsonOut) fs.writeFileSync(jsonOut, `${JSON.stringify(evidence, null, 2)}\n`);

if (errors.length > 0) {
  console.error(`Trazabilidad NO verificada (${errors.length}):\n`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(
  `Trazabilidad OK: ${version} · tag ${evidence.tag} · commit ${String(commit).slice(0, 12)} · ${names.length} paquetes con CHANGELOG.`,
);
