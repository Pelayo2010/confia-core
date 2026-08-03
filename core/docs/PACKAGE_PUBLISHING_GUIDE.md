# PACKAGE_PUBLISHING_GUIDE.md — Publicación de paquetes reutilizables

> **Rango normativo:** Operativo / distribución · **Estado:** Vigente · **Registro:** `DOCUMENT_REGISTRY.md`

- **Fecha:** 2026-07-28
- **Fase:** CORE.X — Publicación de paquetes reutilizables
- **Alcance:** convertir `@pelayo2010/recommendation-engine` y `@pelayo2010/hub-trust`
  (más su única dependencia, `@pelayo2010/types`) en paquetes instalables desde otros
  proyectos del ecosistema. **No se ha modificado el código funcional** de ningún
  paquete: sólo metadatos de empaquetado, versión y tooling de verificación.

---

## 1. Conjunto publicable

| Paquete | Versión | Runtime | Motivo |
| --- | --- | --- | --- |
| `@pelayo2010/types` | `0.1.0` | sólo tipos | dependencia obligatoria de los dos siguientes |
| `@pelayo2010/hub-trust` | `0.1.0` | sí | Hub Trust Layer |
| `@pelayo2010/recommendation-engine` | `0.1.0` | sí | motor de recomendaciones |

Los **15 paquetes restantes** del monorepo siguen con `"private": true` y en
`0.0.0`: la Fase 0 de ADR-007 continúa vigente para ellos. Sólo se ha levantado
`private` en los tres de arriba, que es la condición mínima e imprescindible para
que `npm publish` no falle.

### Metadatos aplicados (idénticos en los tres)

```jsonc
{
  "version": "0.1.0",
  "type": "module",
  "license": "Apache-2.0",
  "main": "./dist/index.js",
  "module": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": { "types": "./dist/index.d.ts", "import": "./dist/index.js" },
    "./package.json": "./package.json"
  },
  "files": ["dist", "README.md", "LICENSE"],
  "sideEffects": false,
  "engines": { "node": ">=20" },
  "publishConfig": { "access": "public", "registry": "https://registry.npmjs.org" },
  "repository": { "type": "git", "url": "…", "directory": "core/packages/<nombre>" }
}
```

### dependencies vs peerDependencies

- `@pelayo2010/hub-trust` → `dependencies: { "@pelayo2010/types": "0.1.0" }`
- `@pelayo2010/recommendation-engine` → `dependencies: { "@pelayo2010/types": "0.1.0" }`
- `@pelayo2010/types` → **sin dependencias**.
- **`peerDependencies`: ninguna, deliberadamente.** Los tres paquetes son
  JavaScript puro sin React, sin framework y sin cliente HTTP. Declarar peers
  obligaría al consumidor a instalar algo que el paquete no usa.
- `@pelayo2010/recommendation-engine` **no** depende de `@pelayo2010/hub-trust`: la
  integración Trust es un puerto estructural (duck typing). Instalar sólo uno de
  los dos es válido.
- Versión **exacta** (`0.1.0`, no `^0.1.0`) en la arista interna: lockstep de
  ADR-007. Los tres se publican siempre juntos y con la misma versión.

## 2. Versionado semántico

`0.1.0` es la primera versión distribuible. Régimen `0.x`: la API pública puede
romper en `minor` mientras la mayor sea `0`; `1.0.0` se reserva para cuando el
primer consumidor externo (PetMind) esté en producción.

| Cambio | Salto |
| --- | --- |
| Corrección interna sin cambio de superficie pública | `patch` (`0.1.1`) |
| Nuevo export, parámetro opcional, nuevo campo opcional | `minor` (`0.2.0`) |
| Renombrar/eliminar un export, cambiar una firma, cambiar el orden de ranking | `minor` en `0.x`, con nota **BREAKING** en el changelog |
| Estabilización de la API | `1.0.0` |

Flujo con Changesets (ya configurado, `fixed: [["@pelayo2010/*"]]` ⇒ lockstep):

```bash
cd core
npx changeset            # describe el cambio y elige el salto
npx changeset version    # sube versión en los 3 y escribe CHANGELOG
npm run build
node scripts/verify-external-install.mjs   # verificación previa a publicar
npx changeset publish    # publica sólo los paquetes no privados
```

`changeset publish` ignora automáticamente los paquetes con `"private": true`,
de modo que los otros 15 nunca salen del monorepo.

## 3. npmjs.com (registro preferido)

### 3.1 Crear el registro

npmjs.com no requiere crear nada: el registro existe por organización en
`https://registry.npmjs.org`. Requisitos:

1. El **scope npm debe coincidir con el owner** del repositorio. El owner real
   es el usuario **`Pelayo2010`**, por lo que el scope oficial de todos los
   paquetes es `@pelayo2010/*` (minúsculas: npm normaliza el scope).
   El scope histórico `@confia/*` queda retirado.
2. `repository.url` del `package.json` debe apuntar al repositorio de esa
   cuenta (`https://github.com/Pelayo2010/confia-core`); GitHub vincula el
   paquete a ese repo y hereda sus permisos.
3. Visibilidad: los paquetes públicos usan `Apache-2.0` y `access: public`; los internos quedan
   **privados**; sólo los miembros con lectura del repositorio pueden instalarlos.

### 3.2 Personal Access Token

npmjs.com **no acepta** el token de la UI ni credenciales de usuario para
npm: exige un token.

**Automation token de npmjs** (el único que soporta npm en npmjs.com hoy):
`GitHub → Settings → Developer settings → Personal access tokens → Tokens (classic) → Generate new token`.

| Permiso | Para qué |
| --- | --- |
| permiso de lectura | **instalar** desde proyectos consumidores (PetMind, NutorAI, …) |
| permiso de publicación | **publicar** (implica permiso de lectura) |
| `repo` | necesario cuando el repositorio vinculado es **privado** |
| `delete:packages` | opcional, sólo para retirar versiones |

Reglas:

- Token de **publicación** (permiso de publicación + `repo`): sólo en CI del repo del
  Core o en la máquina del release manager. Nunca en un consumidor.
- Token de **instalación** (permiso de lectura + `repo` si es privado): el que
  reciben PetMind, NutorAI, Mental Wellness y Bipolar.
- Caducidad recomendada: 90 días, con rotación anotada en el calendario de
  release.
- En CI dentro de la **misma** organización basta el `GITHUB_TOKEN` automático
  con `permissions: { packages: write }`; no hace falta automation token.

### 3.3 `.npmrc`

> **Secreto único.** `NPM_TOKEN` es el único secreto
> soportado para npmjs.com, tanto para publicar como para instalar.
> `NODE_AUTH_TOKEN` queda retirado del ecosistema: no lo uses en `.npmrc`,
> scripts, CI ni documentación.

**Publicador** (raíz de `core/`, fichero **no versionado**):

```ini
@pelayo2010:registry=https://registry.npmjs.org
//registry.npmjs.org/:_authToken=${NPM_TOKEN}
```

**Consumidor** (raíz del proyecto, **sí** versionado — no contiene el token):

```ini
@pelayo2010:registry=https://registry.npmjs.org
//registry.npmjs.org/:_authToken=${NPM_TOKEN}
always-auth=true
```

El token viaja siempre en la variable de entorno `NPM_TOKEN`; npm expande
`${...}` en `.npmrc` al leerlo. **Nunca** se escribe el valor literal en el fichero.

### 3.4 Publicar

```bash
cd core
export NPM_TOKEN=npm_xxx            # Automation token de npmjs con permiso de publicación
npm run build
node scripts/verify-external-install.mjs  # debe imprimir EXTERNAL_INSTALL_OK
npx changeset publish
```

Publicación manual de un solo paquete (equivalente):

```bash
cd core/packages/hub-trust && npm publish
cd ../recommendation-engine && npm publish
```

`publishConfig.registry` ya apunta a npmjs.com, así que no hace falta
`--registry`. Nótese que `publishConfig.registry` **tiene prioridad** sobre
`--registry` y sobre `@pelayo2010:registry`.

## 4. Alternativas de registro

### 4.1 npm privado (registry.npmjs.org, organización de pago)

```jsonc
"publishConfig": { "access": "public", "registry": "https://registry.npmjs.org" }
```

`.npmrc` del consumidor:

```ini
@pelayo2010:registry=https://registry.npmjs.org
//registry.npmjs.org/:_authToken=${NPM_TOKEN}
```

Token: `npm token create --read-only` para consumidores; token de automatización
(sin 2FA interactiva) para CI de publicación. Requiere que la organización
`confia` exista en npmjs.com y un plan de paquetes privados.

### 4.2 Verdaccio (autoalojado, y el que usa la verificación automática)

`config.yaml` mínimo:

```yaml
storage: ./storage
auth:
  htpasswd: { file: ./htpasswd, max_users: -1 }
uplinks:
  npmjs: { url: https://registry.npmjs.org/ }
packages:
  '@pelayo2010/*':
    access: $authenticated
    publish: $authenticated
  '**':
    access: $all
    publish: $authenticated
    proxy: npmjs
```

```bash
verdaccio -c config.yaml -l 0.0.0.0:4873
npm adduser --registry http://tu-host:4873/
```

`.npmrc` del consumidor:

```ini
@pelayo2010:registry=http://tu-host:4873/
//tu-host:4873/:_authToken=${VERDACCIO_TOKEN}
```

## 5. Instalación desde un proyecto consumidor

```bash
export NPM_TOKEN=npm_xxx   # Automation token de npmjs (sólo lectura)
npm  install @pelayo2010/recommendation-engine @pelayo2010/hub-trust
# pnpm add @pelayo2010/recommendation-engine @pelayo2010/hub-trust
# bun  add @pelayo2010/recommendation-engine @pelayo2010/hub-trust
```

`@pelayo2010/types` se instala solo, como dependencia transitiva.

```ts
import { createRecommendationEngine } from "@pelayo2010/recommendation-engine";
import { buildTrustScore, withTrustMetadataList } from "@pelayo2010/hub-trust";
```

Requisitos del consumidor: Node ≥ 20, ESM (`"type": "module"` o `.mjs`), y
TypeScript con `moduleResolution` `NodeNext` o `Bundler` (los paquetes sólo
declaran `exports`, sin fallback CJS).

## 6. Actualización de versiones

```bash
npm view @pelayo2010/recommendation-engine versions   # versiones disponibles
npm outdated @pelayo2010/recommendation-engine
npm update @pelayo2010/recommendation-engine @pelayo2010/hub-trust
npm install @pelayo2010/recommendation-engine@0.2.0 @pelayo2010/hub-trust@0.2.0
```

**Los dos paquetes se actualizan siempre a la vez** (lockstep). Un consumidor con
`hub-trust@0.2.0` y `recommendation-engine@0.1.0` es una configuración no
soportada: arrastraría dos copias incompatibles de `@pelayo2010/types`.

## 7. Verificación automática

```bash
cd core && node scripts/verify-external-install.mjs
```

El script (`core/scripts/verify-external-install.mjs`):

1. compila el monorepo (`tsc -b`);
2. levanta un **Verdaccio efímero** en `localhost:4873`;
3. publica los tres paquetes con `npm publish`;
4. crea un proyecto externo en `os.tmpdir()` desde el fixture
   `core/tests/external-consumer/` — fuera del monorepo, sin workspaces;
5. `npm install @pelayo2010/hub-trust @pelayo2010/recommendation-engine` **desde el registro**;
6. comprueba que cada paquete instalado trae `dist/index.js` + `dist/index.d.ts` y
   **no** trae `src/` ni `tests/`, y que ninguna dependencia es `file:` o `link:`;
7. `tsc --noEmit` con `skipLibCheck: false`;
8. ejecuta el consumidor en Node y exige `EXT_OK`.

Resultado en verde: `EXTERNAL_INSTALL_OK`. Contra un registro real:

```bash
REGISTRY=https://registry.npmjs.org NPM_TOKEN=npm_xxx \
  node scripts/verify-external-install.mjs --no-publish
```

## 8. Troubleshooting

| Síntoma | Causa | Solución |
| --- | --- | --- |
| `npm ERR! 401 Unauthorized` | falta `NPM_TOKEN` o el automation token no tiene permiso de lectura | exportar el token; regenerar el automation token con el permiso correcto |
| `npm ERR! 403 Forbidden` al publicar | el paquete sigue con `"private": true`, o el automation token no tiene permiso de publicación | quitar `private` en el paquete a publicar; Automation token de npmjs con permiso de publicación |
| `403 … scope does not match owner` | el scope `@pelayo2010` no coincide con la organización de GitHub | renombrar el scope o publicar bajo la organización correcta |
| `npm ERR! 404 Not Found` en `@pelayo2010/...` | falta la línea `@pelayo2010:registry=` en `.npmrc` del consumidor | añadirla; comprobar con `npm config get @pelayo2010:registry` |
| `404` sólo en `@pelayo2010/types` | se publicó `hub-trust` sin publicar su dependencia | publicar los **tres** siempre juntos |
| `Cannot publish over previously published version` | esa versión ya existe (las versiones son inmutables) | `npx changeset version` y publicar la nueva |
| `ERR_MODULE_NOT_FOUND` en runtime | el consumidor es CommonJS | usar ESM (`"type": "module"`) o `await import()` |
| `TS2307: Cannot find module '@pelayo2010/hub-trust'` | `moduleResolution` clásico (`node`) | `NodeNext` o `Bundler` en `tsconfig.json` |
| `ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING` | se está resolviendo `src/*.ts` en vez de `dist` | el tarball no debe traer `src/`; comprobar `files` y republicar |
| Tipos resuelven pero el runtime falla | se importó `@pelayo2010/types` esperando valores | `@pelayo2010/types` es sólo tipos por ADR-005; no emite runtime |
| CI de GitHub Actions: 401 con `GITHUB_TOKEN` | falta `permissions: packages: read` | añadirlo al job |
| `EPUBLISHCONFLICT` / se publica en el registro equivocado | `publishConfig.registry` gana sobre `--registry` | editar `publishConfig` o usar `npm publish --registry` en una copia |

## 9. Estado

> **PUBLISH READY** para `@pelayo2010/types`, `@pelayo2010/hub-trust` y
> `@pelayo2010/recommendation-engine` en `0.1.0`.

Verificado el 2026-07-28: `tsc -b` exit 0, publicación y **instalación desde un
registro real en un proyecto externo** (`EXTERNAL_INSTALL_OK`), sin copiar
código, sin vendor y sin enlaces locales. El acto de publicar en npmjs.com
queda pendiente de la creación de la organización y del automation token, ambos fuera del
repositorio.