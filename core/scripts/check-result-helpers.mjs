#!/usr/bin/env node
// Mejora rápida: los helpers `ok`/`err`/`coreError`/`isOk`/`isErr`/`messageOf`
// están replicados porque `@pelayo2010/types` no puede emitir runtime (ADR-005)
// y ningún paquete de dominio puede depender de `runtime`. La duplicación
// textual queda tolerada, pero la DIVERGENCIA SEMÁNTICA no: este check compara
// cada implementación con la canónica de `packages/runtime/src/result.ts`.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const HELPERS = ["ok", "err", "coreError", "isOk", "isErr", "messageOf"];

/** Extrae el cuerpo normalizado de cada helper exportado del fichero. */
function extract(source) {
  const found = {};
  for (const name of HELPERS) {
    const start = source.indexOf(`export function ${name}`);
    if (start === -1) continue;
    let i = source.indexOf("{", source.indexOf(")", start));
    let depth = 0;
    let end = i;
    for (; end < source.length; end += 1) {
      if (source[end] === "{") depth += 1;
      else if (source[end] === "}") {
        depth -= 1;
        if (depth === 0) break;
      }
    }
    found[name] = source
      .slice(i, end + 1)
      .replace(/\s+/g, " ")
      .trim();
  }
  return found;
}

const canonicalFile = path.join(root, "packages/runtime/src/result.ts");
const canonical = extract(fs.readFileSync(canonicalFile, "utf8"));
for (const name of HELPERS) {
  if (!(name in canonical)) {
    console.error(`La referencia canónica no define \`${name}\`: ${canonicalFile}`);
    process.exit(1);
  }
}

const errors = [];
let checked = 0;
for (const dir of fs.readdirSync(path.join(root, "packages")).sort()) {
  for (const base of ["result.ts", "core-result.ts"]) {
    const file = path.join(root, "packages", dir, "src", base);
    if (!fs.existsSync(file) || file === canonicalFile) continue;
    const local = extract(fs.readFileSync(file, "utf8"));
    for (const [name, body] of Object.entries(local)) {
      checked += 1;
      if (body !== canonical[name]) {
        errors.push(`packages/${dir}/src/${base}: \`${name}\` divergente de runtime/src/result.ts`);
      }
    }
  }
}

if (errors.length > 0) {
  console.error(`Divergencia en helpers de Result (${errors.length}):\n`);
  for (const e of errors) console.error(`  - ${e}`);
  console.error("\nSincroniza la implementación con packages/runtime/src/result.ts.");
  process.exit(1);
}
console.log(`Helpers de Result coherentes: ${checked} implementaciones idénticas a la canónica.`);
