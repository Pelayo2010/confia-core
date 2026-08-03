#!/usr/bin/env node
// A-2 · Verificación de provenance y attestations contra el registro real.
//
// Comprueba, para una versión concreta y para los 21 paquetes, que el registro
// npm expone:
//   1. la versión publicada (lockstep),
//   2. `dist.attestations` (provenance generada por el workflow, no a mano),
//   3. una declaración SLSA cuyo repositorio, commit y workflow coinciden con
//      los esperados,
//   4. `gitHead` coherente con el commit publicado (cuando el registro lo trae).
//
// Uso:
//   node scripts/verify-provenance.mjs                       # versión del repo
//   node scripts/verify-provenance.mjs --version 1.0.0
//   node scripts/verify-provenance.mjs --commit <sha> --repo Pelayo2010/confia-core
//   node scripts/verify-provenance.mjs --json evidence.json
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const packagesDir = path.join(root, "packages");
const REGISTRY = process.env["NPM_PUBLIC_REGISTRY"] ?? "https://registry.npmjs.org";
const REPO = "Pelayo2010/confia-core";

const arg = (name, fallback = undefined) => {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? fallback : process.argv[i + 1];
};

const names = fs.readdirSync(packagesDir).sort();
const localVersion = JSON.parse(
  fs.readFileSync(path.join(packagesDir, names[0], "package.json"), "utf8"),
).version;

const version = arg("version", localVersion);
const expectedRepo = arg("repo", REPO);
const expectedCommit = arg("commit");
const jsonOut = arg("json");

async function fetchJson(url) {
  const res = await fetch(url, { headers: { accept: "application/json" } });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} — ${url}`);
  return res.json();
}

const errors = [];
const evidence = { version, repository: expectedRepo, commit: expectedCommit ?? null, packages: {} };

for (const name of names) {
  const pkg = `@pelayo2010/${name}`;
  const record = { published: false, attestations: false, slsa: null, gitHead: null };
  try {
    const meta = await fetchJson(`${REGISTRY}/${encodeURIComponent(pkg)}`);
    const v = meta.versions?.[version];
    if (!v) {
      errors.push(`${pkg}: la versión ${version} no está publicada`);
      evidence.packages[pkg] = record;
      continue;
    }
    record.published = true;
    record.integrity = v.dist?.integrity ?? null;
    record.gitHead = v.gitHead ?? null;

    const att = v.dist?.attestations;
    if (!att?.url) {
      errors.push(`${pkg}@${version}: sin provenance (dist.attestations ausente)`);
    } else {
      record.attestations = true;
      record.attestationsUrl = att.url;
      const bundle = await fetchJson(att.url);
      const list = bundle.attestations ?? [];
      const provenance = list.find((a) => String(a.predicateType ?? "").includes("provenance"));
      if (!provenance) {
        errors.push(`${pkg}@${version}: attestations sin predicado de provenance`);
      } else {
        const payload = provenance.bundle?.dsseEnvelope?.payload;
        if (!payload) {
          errors.push(`${pkg}@${version}: provenance sin envelope DSSE`);
        } else {
          const stmt = JSON.parse(Buffer.from(payload, "base64").toString("utf8"));
          const pred = stmt.predicate ?? {};
          const uri = pred.buildDefinition?.externalParameters?.workflow?.repository ?? "";
          const sha =
            pred.buildDefinition?.resolvedDependencies?.[0]?.digest?.gitCommit ??
            pred.buildDefinition?.externalParameters?.workflow?.ref ??
            "";
          const workflow = pred.buildDefinition?.externalParameters?.workflow?.path ?? "";
          record.slsa = { repository: uri, commit: sha, workflow };
          if (expectedRepo && !uri.includes(expectedRepo))
            errors.push(`${pkg}@${version}: provenance apunta a ${uri || "?"}, no a ${expectedRepo}`);
          if (expectedCommit && sha && !String(sha).startsWith(expectedCommit.slice(0, 12)))
            errors.push(`${pkg}@${version}: provenance con commit ${sha}, esperado ${expectedCommit}`);
          if (!workflow) errors.push(`${pkg}@${version}: provenance sin workflow de origen`);
        }
      }
    }
    if (expectedCommit && record.gitHead && record.gitHead !== expectedCommit)
      errors.push(`${pkg}@${version}: gitHead ${record.gitHead} != ${expectedCommit}`);
  } catch (error) {
    errors.push(`${pkg}: ${error.message}`);
  }
  evidence.packages[pkg] = record;
}

if (jsonOut) fs.writeFileSync(jsonOut, `${JSON.stringify(evidence, null, 2)}\n`);

const withAtt = Object.values(evidence.packages).filter((p) => p.attestations).length;
console.log(
  `Provenance ${version}: ${Object.values(evidence.packages).filter((p) => p.published).length}/${names.length} publicados, ${withAtt}/${names.length} con attestations verificadas.`,
);

if (errors.length > 0) {
  console.error(`\nProvenance NO verificada (${errors.length}):\n`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log("Provenance y attestations verificadas contra el registro público.");
