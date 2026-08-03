# Informe de validación previa a publicación — ConfÍA Core

Fecha: 2026-07-29 · **No se ha publicado ningún paquete.**

## 1. Errores encontrados: 4

| # | Problema | Corrección |
|---|---|---|
| 1 | `node_modules` incompleto: `bun install` no completaba (contención de procesos + lockfile). | Reinstalación limpia con `npm install` (250 paquetes, 7 s). |
| 2 | `core/scripts/verify-external-install.mjs` usaba `npm.pkg.github.com` y `GITHUB_PERSONAL_ACCESS_TOKEN`. | Migrado a `https://registry.npmjs.org` y `NPM_TOKEN`. |
| 3 | Guías activas (`PACKAGE_PUBLISHING_GUIDE.md`, `PETMIND_SETUP.md`, `docs/confia-core-release-plan.md`) documentaban GitHub Packages, PAT `read/write:packages` y `access: restricted`. | Reescritas a npmjs.com, `NPM_TOKEN` (automation token) y `access: public`. |
| 4 | 17 `package.json` sin `publishConfig` normalizado (`access: restricted`, sin registry). | Normalizados a `{ "access": "public", "registry": "https://registry.npmjs.org" }` + `license: Apache-2.0`. |

## 2. Validaciones ejecutadas (tras las correcciones, ciclo completo desde cero)

| Validación | Comando | Resultado |
|---|---|---|
| Reinstalación completa | `rm -rf node_modules && npm install` | ✅ 250 paquetes |
| Build | `npx tsc -b --force` | ✅ exit 0, sin errores |
| Typecheck | `tsc -b` (mismo pipeline, `noEmit` por proyecto) | ✅ exit 0 |
| Tests | `npx vitest run` | ✅ **41/41** (3 ficheros: types 4, hub-trust 15, recommendation-engine 22) |
| Lint | `npx eslint packages` | ✅ exit 0, 0 warnings |
| Exports públicos | import de `dist/index.js` | ✅ types 0 exports de runtime (paquete sólo-tipos, esperado por ADR-005), hub-trust **19**, recommendation-engine **35** — sin cambios respecto al estado previo |
| Empaquetado | `npm pack --dry-run` | ✅ types 28 ficheros, hub-trust 40, recommendation-engine 76; sólo `dist/`, `README.md`, `LICENSE`, `NOTICE` |

## 3. Referencias prohibidas

`npm.pkg.github.com`, `GITHUB_PERSONAL_ACCESS_TOKEN`, `CONFIA_NPM_TOKEN`, `UNLICENSED`,
`workspace:*`, `file:`, `link:` → **0 apariciones en código, configuración y documentación operativa.**

Quedan 5 ficheros con menciones, todos **registros históricos de auditoría inmutables**
(no configuración): `CORE_BOOTSTRAP_PLAN.md`, `docs/PACKAGE_PUBLICATION_REPORT.md`,
`docs/PACKAGING_APPLY_REPORT.md`, `docs/PACKAGING_RELEASE_READINESS_V1.md`,
`docs/LICENSE_APACHE2_ADOPTION_REPORT.md`. No afectan a build ni a publicación.

## 4. Dependencias

- Cero dependencias npm de terceros en runtime; cero peerDependencies.
- Dependencias internas por versión exacta (`0.1.0`) o `*`; ningún `workspace:`, `file:` ni `link:`.
- `core/.npmrc`: sólo `@pelayo2010:registry=https://registry.npmjs.org` + `_authToken=${NPM_TOKEN}`.

## 5. Licencias

- 20/20 `package.json` con `"license": "Apache-2.0"`.
- `LICENSE` + `NOTICE` en la raíz y en cada paquete, incluidos en `files`.

## 6. Estado de publicación

Los tres paquetes públicos (`@pelayo2010/types`, `@pelayo2010/hub-trust`,
`@pelayo2010/recommendation-engine`) **no dependen de ninguna configuración de
GitHub Packages**: `publishConfig` apunta a npmjs, la autenticación es `NPM_TOKEN`
y `npm pack --dry-run` genera tarballs correctos.

Único requisito externo pendiente: un **automation token válido de npmjs.com**
(el `NPM_TOKEN` almacenado devolvió 401 en el último intento) y que el scope
`@pelayo2010` esté disponible/reclamado en npmjs.

## 7. Conclusión

Build ✅ · Typecheck ✅ · Tests 100 % ✅ · Lint ✅ · Sin regresiones ✅ ·
Sin GitHub Packages ✅ · Sin secretos privados ✅ · **Listo para `npm publish`**
en cuanto se disponga de un `NPM_TOKEN` válido. No se ha publicado nada.
