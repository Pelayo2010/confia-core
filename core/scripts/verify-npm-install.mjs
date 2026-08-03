#!/usr/bin/env node
// Verificación de consumo REAL desde el registro público: instala los 21
// paquetes de una versión concreta en un proyecto limpio fuera del monorepo y
// comprueba ESM, rechazo de CJS, resolución de tipos y TypeScript strict con
// `skipLibCheck: false`.
//
//   node scripts/verify-npm-install.mjs                 # versión de los manifiestos
//   node scripts/verify-npm-install.mjs --version 0.2.1
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const packagesDir = path.join(root, "packages");
const REGISTRY = process.env["NPM_PUBLIC_REGISTRY"] ?? "https://registry.npmjs.org";
const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? fallback : process.argv[i + 1];
};

const names = fs.readdirSync(packagesDir).sort();
const version = arg(
  "version",
  JSON.parse(fs.readFileSync(path.join(packagesDir, "types", "package.json"), "utf8")).version,
);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "confia-npm-"));
const run = (cmd, args, cwd = tmp) => {
  try {
    return execFileSync(cmd, args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch (error) {
    console.error(`\nFALLO: ${cmd} ${args.join(" ")}\n${error.stdout ?? ""}${error.stderr ?? ""}`);
    process.exit(1);
  }
};

console.log(`== instalando ${names.length} paquetes @${version} desde ${REGISTRY}`);
fs.writeFileSync(
  path.join(tmp, "package.json"),
  `${JSON.stringify({ name: "confia-npm-consumer", private: true, type: "module", version: "0.0.0" }, null, 2)}\n`,
);
fs.writeFileSync(path.join(tmp, ".npmrc"), `@pelayo2010:registry=${REGISTRY}\n`);
run("npm", [
  "install",
  "--ignore-scripts",
  "--no-audit",
  "--no-fund",
  ...names.map((n) => `@pelayo2010/${n}@${version}`),
  `typescript@${JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")).devDependencies.typescript.replace("^", "")}`,
]);

// Árbol instalado: sólo los 21 paquetes + TypeScript. Cero terceros.
const installed = fs.readdirSync(path.join(tmp, "node_modules")).filter((d) => !d.startsWith("."));
const thirdParty = installed.filter((d) => d !== "@pelayo2010" && d !== "typescript");
if (thirdParty.length > 0) {
  console.error(`FALLO: dependencias de terceros en el árbol: ${thirdParty.join(", ")}`);
  process.exit(1);
}
for (const name of names) {
  const dir = path.join(tmp, "node_modules", "@pelayo2010", name);
  for (const f of ["dist/index.js", "dist/index.d.ts", "README.md", "CHANGELOG.md", "LICENSE"]) {
    if (!fs.existsSync(path.join(dir, f))) {
      console.error(`FALLO: ${name} sin ${f}`);
      process.exit(1);
    }
  }
  for (const f of ["src", "tests"]) {
    if (fs.existsSync(path.join(dir, f))) {
      console.error(`FALLO: ${name} publica ${f}/`);
      process.exit(1);
    }
  }
}

// Smoke ESM real de los 21.
const smoke = names.map((n, i) => `import * as m${i} from "@pelayo2010/${n}";`).join("\n");
fs.writeFileSync(
  path.join(tmp, "smoke.mjs"),
  `${smoke}\nconst mods=[${names.map((_, i) => `m${i}`).join(",")}];\n` +
    `console.log(JSON.stringify({packages:mods.length,runtime:mods.filter(m=>Object.keys(m).length>0).length}));\n`,
);
const smokeOut = run("node", ["smoke.mjs"]).trim();
console.log(`== smoke ESM: ${smokeOut}`);

// CJS debe seguir rechazado (ESM-only intencional).
let cjsRejected = false;
try {
  execFileSync("node", ["-e", 'require("@pelayo2010/types")'], { cwd: tmp, stdio: "pipe" });
} catch {
  cjsRejected = true;
}
if (!cjsRejected) {
  console.error("FALLO: require() de un paquete ESM-only no fue rechazado");
  process.exit(1);
}

// TypeScript strict, skipLibCheck: false, sobre los .d.ts publicados.
fs.mkdirSync(path.join(tmp, "src"), { recursive: true });
fs.writeFileSync(path.join(tmp, "src", "all.ts"), smoke);
fs.writeFileSync(
  path.join(tmp, "tsconfig.json"),
  `${JSON.stringify(
    {
      compilerOptions: {
        strict: true,
        module: "nodenext",
        moduleResolution: "nodenext",
        target: "es2022",
        noEmit: true,
        skipLibCheck: false,
        exactOptionalPropertyTypes: true,
        noUncheckedIndexedAccess: true,
        noUnusedLocals: false,
      },
      include: ["src"],
    },
    null,
    2,
  )}\n`,
);
run(path.join(tmp, "node_modules", ".bin", "tsc"), ["-p", "tsconfig.json"]);

console.log(
  `NPM_INSTALL_OK — ${names.length} paquetes @${version} instalados desde el registro público, ESM verificado, CJS rechazado, typecheck strict sin errores.`,
);
