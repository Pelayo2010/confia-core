#!/usr/bin/env node
// Publicación en lockstep (ADR-007) con provenance obligatoria.
//
// Se ejecuta EXCLUSIVAMENTE desde `.github/workflows/core-release.yml`, que
// aporta OIDC (`id-token: write`) y `NPM_CONFIG_PROVENANCE=true`. El script se
// niega a publicar sin provenance y sin token, para que no exista una ruta
// manual equivalente.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const packagesDir = path.join(root, "packages");
const dryRun = process.argv.includes("--dry-run");

// Orden topológico: ningún paquete se publica antes que sus dependencias.
const ORDER = [
  "types",
  "kernel",
  "ports",
  "config",
  "event-bus",
  "metrics",
  "notifications",
  "identity",
  "runtime",
  "storage",
  "realtime",
  "vision",
  "authentication",
  "observability",
  "authorization",
  "relationship-authorization",
  "session",
  "guardrails",
  "hub-trust",
  "recommendation-engine",
  "adapters",
];

const present = fs.readdirSync(packagesDir).sort();
const missing = present.filter((p) => !ORDER.includes(p));
if (missing.length > 0) {
  console.error(`Paquetes fuera del orden de publicación: ${missing.join(", ")}`);
  process.exit(1);
}

if (!dryRun) {
  if (process.env["NPM_CONFIG_PROVENANCE"] !== "true") {
    console.error("Publicación abortada: NPM_CONFIG_PROVENANCE debe ser \"true\".");
    process.exit(1);
  }
  if (!process.env["ACTIONS_ID_TOKEN_REQUEST_URL"]) {
    console.error(
      "Publicación abortada: sin OIDC de GitHub Actions no puede generarse provenance.\n" +
        "La publicación manual está prohibida por ADR-014: empuja un tag core-v<versión>.",
    );
    process.exit(1);
  }
  if (!process.env["NODE_AUTH_TOKEN"]) {
    console.error("Publicación abortada: falta NODE_AUTH_TOKEN.");
    process.exit(1);
  }
}

const versions = new Set(
  present.map((p) => JSON.parse(fs.readFileSync(path.join(packagesDir, p, "package.json"), "utf8")).version),
);
if (versions.size !== 1) {
  console.error(`Lockstep roto (ADR-007): ${[...versions].join(", ")}`);
  process.exit(1);
}
const version = [...versions][0];

for (const name of ORDER) {
  const cwd = path.join(packagesDir, name);
  const args = ["publish", "--access", "public", "--provenance"];
  if (dryRun) args.push("--dry-run");
  console.log(`== publicando @pelayo2010/${name}@${version}${dryRun ? " (dry-run)" : ""}`);
  execFileSync("npm", args, { cwd, stdio: "inherit" });
}
console.log(`\nLockstep publicado: ${ORDER.length} paquetes en ${version} con provenance.`);
