# PACKAGE_PUBLICATION_REPORT.md — Publicación oficial 0.1.0

> **Rango normativo:** Operativo / distribución · **Estado:** Vigente · **Registro:** `DOCUMENT_REGISTRY.md`

- **Fecha:** 2026-07-29
- **Fase:** CORE.X — Publicación de paquetes reutilizables
- **Registro:** GitHub Packages (`https://npm.pkg.github.com`)
- **Owner / scope:** `Pelayo2010` → `@pelayo2010/*`
- **Repositorio vinculado:** `Pelayo2010/confia-core` (privado)

---

## 1. Autenticación (evidencias)

El token válido es el guardado como secreto `GITHUB_PERSONAL_ACCESS_TOKEN`
(PAT classic), hoy el **único** secreto soportado del ecosistema. El secreto
anterior devolvía `401 Bad credentials`, no se usó y quedó eliminado.

| Comprobación | Comando | Resultado |
| --- | --- | --- |
| API de GitHub | `GET https://api.github.com/user` | **200** · `login: Pelayo2010` |
| Scopes del PAT | cabecera `x-oauth-scopes` | `delete:packages, repo, write:packages` (implica `read:packages`) |
| Acceso al repositorio | `GET /repos/Pelayo2010/confia-core` | **200** · `private: true` |
| GitHub Packages | `npm whoami --registry=https://npm.pkg.github.com` | `Pelayo2010` |
| Token antiguo (retirado) | `GET /user` | **401 Bad credentials** — descartado y eliminado |

## 2. Build previo

`cd core && npx tsc -b` → exit 0, sin diagnósticos.

## 3. Publicación

`npm publish` ejecutado en cada paquete (el `publishConfig.registry` ya apunta a
GitHub Packages, acceso `restricted`).

| Paquete | Versión | Ficheros | Tamaño tarball | shasum |
| --- | --- | --- | --- | --- |
| `@pelayo2010/types` | 0.1.0 | 27 | 5.4 kB (14.2 kB sin comprimir) | `b036549c689b94070e361da0225c944e4a871f4f` |
| `@pelayo2010/hub-trust` | 0.1.0 | 39 | 16.9 kB (60.1 kB) | `2c88f4bcfad3d476364ec94248d80c809857d6ef` |
| `@pelayo2010/recommendation-engine` | 0.1.0 | 75 | 30.5 kB (128.4 kB) | `d64ba3997b287776132ad31faf43c6c553f8d3e5` |

Los tres salieron con `Publishing to https://npm.pkg.github.com with tag latest and restricted access` y confirmación `+ <paquete>@0.1.0`.

## 4. Verificación en el registro (`npm view` / `npm info`)

```
@pelayo2010/types                  version 0.1.0  tarball .../types/0.1.0/b036549c…
@pelayo2010/hub-trust              version 0.1.0  tarball .../hub-trust/0.1.0/2c88f4bc…
@pelayo2010/recommendation-engine  version 0.1.0  tarball .../recommendation-engine/0.1.0/d64ba399…
```

Los `shasum` devueltos por el registro coinciden con los emitidos en la publicación.

## 5. Instalación en proyecto consumidor limpio

Proyecto creado fuera del monorepo (directorio temporal, sin workspaces, sin
`file:` ni `link:`), con `.npmrc`:

```ini
@pelayo2010:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${GITHUB_PERSONAL_ACCESS_TOKEN}
always-auth=true
```

```bash
npm install @pelayo2010/hub-trust @pelayo2010/recommendation-engine
# added 3 packages in 2s
```

`@pelayo2010/types` se instaló como dependencia transitiva. Aserciones de
empaquetado sobre lo instalado:

- `dist/index.js` y `dist/index.d.ts` presentes en los tres paquetes — **OK**
- Ningún paquete incluye `src/` ni `tests/` — **OK**

## 6. Prueba de humo

Fixture `core/tests/external-consumer` ejecutado contra los paquetes descargados
del registro real:

- `tsc --noEmit` con `skipLibCheck: false`, `moduleResolution: NodeNext` → **TYPECHECK OK**
- `node --experimental-strip-types src/main.ts` → **`EXT_OK 4 símbolos resueltos desde el registro`**
  (`buildTrustScore`, `withTrustMetadataList`, `auditTrustNeutrality`, `createRecommendationEngine`)

## 7. Estado

> **PUBLISHED** — `@pelayo2010/types`, `@pelayo2010/hub-trust` y
> `@pelayo2010/recommendation-engine` en `0.1.0`, instalables desde GitHub
> Packages por cualquier consumidor con un PAT `read:packages` (+ `repo`, al ser
> el repositorio privado).

Los 15 paquetes restantes siguen `"private": true` en `0.0.0` (Fase 0 de ADR-007).
Las versiones publicadas son inmutables: cualquier corrección exige `npx changeset version` y una nueva versión en lockstep.

### Secreto oficial

`GITHUB_PERSONAL_ACCESS_TOKEN` es el **único** secreto soportado para GitHub
Packages (publicación e instalación). El antiguo `NODE_AUTH_TOKEN` quedó
retirado de configuración, scripts y documentación, y su secreto fue eliminado.

### Pendiente operativo

- Distribuir a los consumidores (PetMind, NutorAI, …) un PAT de sólo lectura
  (`read:packages` + `repo`), nunca el de publicación, guardado también como
  `GITHUB_PERSONAL_ACCESS_TOKEN`.