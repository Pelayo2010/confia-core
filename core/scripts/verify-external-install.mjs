#!/usr/bin/env node
// verify-external-install.mjs — Validación de FASE CORE.X (publicación).
//
// Levanta un registro npm real (Verdaccio), publica @pelayo2010/types,
// @pelayo2010/hub-trust y @pelayo2010/recommendation-engine, y los instala desde un
// proyecto externo creado fuera del monorepo. Sin `file:`, sin `npm link`,
// sin workspaces, sin vendor y sin copiar código fuente.
//
//   node scripts/verify-external-install.mjs            # registro local efímero
//   REGISTRY=https://registry.npmjs.org node scripts/verify-external-install.mjs --no-publish
//
// Con --no-publish sólo se ejecuta la parte de consumo (instalar + tipar +
// ejecutar) contra el registro indicado en REGISTRY, usando el token del
// entorno (NPM_TOKEN).

import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const CORE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PACKAGES = ["types", "hub-trust", "recommendation-engine"];
const PUBLISH = !process.argv.includes("--no-publish");
const PORT = Number(process.env.PORT ?? 4873);
const LOCAL_REGISTRY = `http://localhost:${PORT}/`;
const REGISTRY = process.env.REGISTRY ?? LOCAL_REGISTRY;
const TOKEN = process.env.NPM_TOKEN ?? "verdaccio-local";

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "confia-ext-"));
const log = (m) => console.log(`[verify] ${m}`);
const run = (cmd, args, opts = {}) => {
  const r = spawnSync(cmd, args, { stdio: "inherit", encoding: "utf8", ...opts });
  if (r.status !== 0) {
    throw new Error(`fallo: ${cmd} ${args.join(" ")} (exit ${r.status})`);
  }
  return r;
};
const registryHost = new URL(REGISTRY).host;

let verdaccio;
try {
  // 1. Build reproducible del monorepo.
  log("compilando el Core (tsc -b)");
  run("npx", ["tsc", "-b"], { cwd: CORE });

  if (PUBLISH && REGISTRY === LOCAL_REGISTRY) {
    // 2. Registro efímero.
    const conf = path.join(tmp, "verdaccio.yaml");
    fs.writeFileSync(
      conf,
      [
        `storage: ${path.join(tmp, "storage")}`,
        "uplinks: {}",
        "packages:",
        "  '@pelayo2010/*':",
        "    access: $all",
        "    publish: $all",
        "  '**':",
        "    access: $all",
        "    publish: $all",
        "log: { type: stdout, format: pretty, level: warn }",
        "",
      ].join("\n"),
    );
    log(`levantando Verdaccio en ${LOCAL_REGISTRY}`);
    verdaccio = spawn("npx", ["--yes", "verdaccio@6", "-c", conf, "-l", String(PORT)], {
      stdio: "ignore",
      detached: true,
    });
    await waitFor(LOCAL_REGISTRY, 120);
  }

  if (PUBLISH) {
    // 3. Publicación. Se publica desde una copia de trabajo para poder
    //    redirigir `publishConfig.registry` al registro de prueba sin tocar
    //    los package.json del repositorio.
    const stage = path.join(tmp, "stage");
    const npmrc = path.join(tmp, ".npmrc");
    fs.writeFileSync(npmrc, `//${registryHost}/:_authToken=${TOKEN}\n`);
    for (const name of PACKAGES) {
      const dir = path.join(stage, name);
      fs.cpSync(path.join(CORE, "packages", name), dir, { recursive: true });
      const pkgPath = path.join(dir, "package.json");
      const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
      pkg.publishConfig = { ...pkg.publishConfig, registry: REGISTRY };
      fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2));
      log(`publicando @pelayo2010/${name}@${pkg.version} en ${REGISTRY}`);
      run("npm", ["publish"], { cwd: dir, env: { ...process.env, NPM_CONFIG_USERCONFIG: npmrc } });
    }
  }

  // 4. Consumidor externo: fixture copiado fuera del monorepo.
  const consumer = path.join(tmp, "consumer");
  fs.cpSync(path.join(CORE, "tests", "external-consumer"), consumer, { recursive: true });
  fs.writeFileSync(
    path.join(consumer, ".npmrc"),
    `@pelayo2010:registry=${REGISTRY}\n//${registryHost}/:_authToken=${TOKEN}\n`,
  );
  log(`instalando desde ${REGISTRY} en ${consumer}`);
  run("npm", ["install", "@pelayo2010/hub-trust", "@pelayo2010/recommendation-engine"], { cwd: consumer });

  // 5. Aserciones de empaquetado.
  for (const name of ["hub-trust", "recommendation-engine", "types"]) {
    const installed = path.join(consumer, "node_modules", "@pelayo2010", name);
    assert(fs.existsSync(path.join(installed, "dist", "index.js")), `${name}: falta dist/index.js`);
    assert(fs.existsSync(path.join(installed, "dist", "index.d.ts")), `${name}: falta dist/index.d.ts`);
    assert(!fs.existsSync(path.join(installed, "src")), `${name}: el tarball incluye src/`);
    assert(!fs.existsSync(path.join(installed, "tests")), `${name}: el tarball incluye tests/`);
  }
  const deps = JSON.parse(fs.readFileSync(path.join(consumer, "package.json"), "utf8")).dependencies;
  for (const [k, v] of Object.entries(deps ?? {})) {
    assert(!String(v).startsWith("file:") && !String(v).startsWith("link:"), `${k}: dependencia local`);
  }

  // 6. Tipos y runtime.
  log("typecheck del consumidor (skipLibCheck: false)");
  run(path.join(CORE, "node_modules", ".bin", "tsc"), ["--noEmit"], { cwd: consumer });
  log("ejecución del consumidor");
  run("node", ["--experimental-strip-types", "src/main.ts"], { cwd: consumer });

  console.log("\nEXTERNAL_INSTALL_OK — instalación externa verificada sin código copiado ni enlaces locales.");
} finally {
  if (verdaccio?.pid) {
    try {
      process.kill(-verdaccio.pid);
    } catch {
      /* ya terminado */
    }
  }
}

function assert(cond, msg) {
  if (!cond) throw new Error(`aserción fallida: ${msg}`);
}

async function waitFor(url, attempts) {
  for (let i = 0; i < attempts; i += 1) {
    try {
      const res = await fetch(url);
      if (res.ok || res.status === 404) return;
    } catch {
      /* aún arrancando */
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error(`el registro ${url} no respondió`);
}