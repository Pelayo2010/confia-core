#!/usr/bin/env node
// Notas de release derivadas del CHANGELOG generado por Changesets. Sin texto
// escrito a mano: lo que se publica en el Release de GitHub es exactamente lo
// que consta en el CHANGELOG de los paquetes para esa versión.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const packagesDir = path.join(root, "packages");
const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? fallback : process.argv[i + 1];
};

const names = fs.readdirSync(packagesDir).sort();
const version = arg(
  "version",
  JSON.parse(fs.readFileSync(path.join(packagesDir, "types", "package.json"), "utf8")).version,
);
const out = arg("out", path.join(root, "RELEASE_NOTES.md"));

/** Extrae la sección "## <version>" del CHANGELOG de un paquete. */
function section(pkg) {
  const file = path.join(packagesDir, pkg, "CHANGELOG.md");
  if (!fs.existsSync(file)) return null;
  const lines = fs.readFileSync(file, "utf8").split("\n");
  const start = lines.findIndex((l) => l.trim() === `## ${version}`);
  if (start === -1) return null;
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((l) => /^## /.test(l));
  return (end === -1 ? rest : rest.slice(0, end)).join("\n").trim();
}

const bodies = new Map();
for (const name of names) {
  const text = section(name);
  if (text) bodies.set(name, text);
}
if (bodies.size === 0) {
  console.error(`Ningún CHANGELOG contiene una sección "## ${version}".`);
  process.exit(1);
}

// Los 21 comparten changeset (lockstep), así que la nota común es la mayoritaria.
const counts = new Map();
for (const body of bodies.values()) counts.set(body, (counts.get(body) ?? 0) + 1);
const shared = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];

const lines = [
  `# ConfÍA Platform ${version}`,
  "",
  `Publicación en lockstep de los ${names.length} paquetes \`@pelayo2010/*\` (ADR-007).`,
  "",
  "## Cambios",
  "",
  shared,
  "",
  "## Paquetes publicados",
  "",
  ...names.map((n) => `- \`@pelayo2010/${n}@${version}\``),
  "",
  "## Verificación",
  "",
  "```sh",
  `npm install @pelayo2010/types@${version}`,
  `npm audit signatures`,
  "```",
  "",
  "Cada tarball lleva provenance SLSA generada por `.github/workflows/core-release.yml`",
  `y es trazable hasta el tag \`core-v${version}\` y su commit.`,
  "",
];
fs.writeFileSync(out, `${lines.join("\n")}\n`);
console.log(`Notas de release escritas en ${out} (${bodies.size} paquetes con entrada de CHANGELOG).`);
