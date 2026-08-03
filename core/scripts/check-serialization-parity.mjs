#!/usr/bin/env node
// M-1 · Guardián de la serialización canónica replicada.
//
// `canonicalize`, `stableStringify` y `fingerprint` existen en dos paquetes
// (`hub-trust` y `recommendation-engine`) porque ninguno puede depender del
// otro ni de `runtime` (ADR-003, ADR-005) y `@pelayo2010/types` no emite
// runtime (ADR-005). La duplicación textual queda TOLERADA; lo que no se
// tolera es que aparezcan copias nuevas sin control ni que las existentes
// deriven en silencio.
//
// Este check es estructural. La equivalencia semántica se verifica en
// core/tests/serialization-parity.test.ts (mismo gate de `npm run ci`).
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const packagesDir = path.join(root, "packages");
const HELPERS = ["canonicalize", "stableStringify", "fingerprint"];

// Registro de implementaciones autorizadas. Añadir una copia nueva exige
// añadirla aquí de forma explícita y justificarla en el ADR-008.
const REGISTRY = {
  "packages/hub-trust/src/serialization.ts": {
    reason: "Perfil y score de confianza; canonicaliza a JsonValue (ADR-005).",
    fingerprintTakesValue: true,
  },
  "packages/recommendation-engine/src/serializer.ts": {
    reason: "Planes de recomendación; canonicaliza a unknown y hashea strings.",
    fingerprintTakesValue: false,
  },
};

// Hashes de los cuerpos normalizados aceptados. Cualquier cambio de
// implementación obliga a actualizarlos DE FORMA CONSCIENTE junto con el test
// de paridad, de modo que la deriva nunca pase inadvertida.
const ACCEPTED = JSON.parse(
  fs.readFileSync(path.join(root, "api", "serialization-parity.json"), "utf8"),
);

/** Extrae el cuerpo normalizado de cada helper exportado del fichero. */
function extract(source) {
  const found = {};
  for (const name of HELPERS) {
    const start = source.indexOf(`export function ${name}`);
    if (start === -1) continue;
    let open = source.indexOf("{", source.indexOf(")", start));
    let depth = 0;
    let end = open;
    for (; end < source.length; end += 1) {
      if (source[end] === "{") depth += 1;
      else if (source[end] === "}") {
        depth -= 1;
        if (depth === 0) break;
      }
    }
    found[name] = source
      .slice(open, end + 1)
      .replace(/\s+/g, " ")
      .trim();
  }
  return found;
}

const sha = (text) => crypto.createHash("sha256").update(text).digest("hex").slice(0, 16);

const errors = [];
const found = new Map();

for (const dir of fs.readdirSync(packagesDir).sort()) {
  const srcDir = path.join(packagesDir, dir, "src");
  if (!fs.existsSync(srcDir)) continue;
  for (const base of fs.readdirSync(srcDir)) {
    if (!base.endsWith(".ts")) continue;
    const rel = `packages/${dir}/src/${base}`;
    const bodies = extract(fs.readFileSync(path.join(srcDir, base), "utf8"));
    if (Object.keys(bodies).length === 0) continue;
    found.set(rel, bodies);
  }
}

// 1. Ninguna copia fuera del registro.
for (const rel of found.keys()) {
  if (!REGISTRY[rel]) {
    errors.push(
      `copia no autorizada de la serialización canónica en ${rel}. ` +
        "Reutiliza una implementación existente o registra la copia en " +
        "scripts/check-serialization-parity.mjs y en ADR-008.",
    );
  }
}

// 2. Ninguna copia registrada desaparecida.
for (const rel of Object.keys(REGISTRY)) {
  if (!found.has(rel)) errors.push(`implementación registrada ausente: ${rel}`);
}

// 3. Ningún cuerpo divergente respecto al hash aceptado.
let checked = 0;
for (const [rel, bodies] of found) {
  if (!REGISTRY[rel]) continue;
  for (const name of HELPERS) {
    if (!(name in bodies)) {
      errors.push(`${rel}: falta \`${name}\``);
      continue;
    }
    checked += 1;
    const digest = sha(bodies[name]);
    const expected = ACCEPTED[rel]?.[name];
    if (!expected) {
      errors.push(`${rel}: \`${name}\` sin hash aceptado en api/serialization-parity.json`);
    } else if (digest !== expected) {
      errors.push(
        `${rel}: \`${name}\` cambió (${expected} -> ${digest}). ` +
          "Actualiza api/serialization-parity.json y core/tests/serialization-parity.test.ts en el mismo commit.",
      );
    }
  }
}

if (errors.length > 0) {
  console.error(`Paridad de serialización canónica ROTA (${errors.length}):\n`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(
  `Serialización canónica bajo control: ${found.size} implementaciones registradas, ${checked} cuerpos con hash estable.`,
);
