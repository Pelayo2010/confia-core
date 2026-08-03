# PETMIND_SETUP.md — Consumo del Core desde PetMind

> **Rango normativo:** Operativo / integración · **Estado:** Vigente · **Registro:** `DOCUMENT_REGISTRY.md`

- **Fecha:** 2026-07-28
- **Alcance:** todo lo que PetMind necesita para instalar
  `@pelayo2010/recommendation-engine` y `@pelayo2010/hub-trust` desde el registro.
- **PetMind no se ha modificado.** Este documento es la receta; su aplicación
  ocurre en el repositorio de PetMind, no aquí.

---

## 1. `.npmrc` (raíz de PetMind, versionado)

Contenido completo. No contiene ningún secreto: el token se expande desde el
entorno.

```ini
# ConfÍA Core — paquetes públicos servidos por npmjs.com
@pelayo2010:registry=https://registry.npmjs.org
//registry.npmjs.org/:_authToken=${NPM_TOKEN}
always-auth=true

# El resto del árbol sigue viniendo del registro público
registry=https://registry.npmjs.org/
```

Variante Verdaccio autoalojado (sustituye las dos primeras líneas):

```ini
@pelayo2010:registry=http://registry.interno:4873/
//registry.interno:4873/:_authToken=${NPM_TOKEN}
```

> `.npmrc` **sí** se versiona. Lo que nunca se versiona es el valor del token.

## 2. Comandos

```bash
export NPM_TOKEN=npm_xxx   # Automation token de npmjs (sólo lectura) (+ repo si el repo es privado)

# npm
npm install @pelayo2010/recommendation-engine@0.1.0 @pelayo2010/hub-trust@0.1.0

# pnpm  (requiere además la línea de §3)
pnpm add @pelayo2010/recommendation-engine@0.1.0 @pelayo2010/hub-trust@0.1.0

# bun
bun add @pelayo2010/recommendation-engine@0.1.0 @pelayo2010/hub-trust@0.1.0
```

`@pelayo2010/types@0.1.0` entra como dependencia transitiva; no se instala a mano.

Actualización (siempre los dos a la vez, lockstep):

```bash
npm install @pelayo2010/recommendation-engine@0.2.0 @pelayo2010/hub-trust@0.2.0
pnpm up "@pelayo2010/*" --latest
```

### pnpm

pnpm no expande `${NPM_TOKEN}` en algunos entornos antiguos; con pnpm ≥ 9
funciona igual que npm. Añadir a `.npmrc` si se usan hoists estrictos:

```ini
public-hoist-pattern[]=@pelayo2010/*
```

## 3. Variables de entorno

| Variable | Dónde | Valor | Obligatoria |
| --- | --- | --- | --- |
| `NPM_TOKEN` | local + CI (build secret) | Automation token de npmjs (sólo lectura) (y `repo` si el repositorio del Core es privado) | **sí** |
| `NPM_CONFIG_USERCONFIG` | opcional | ruta a un `.npmrc` alternativo | no |

Ninguna variable en **runtime**: los paquetes son código puro, sin red, sin
ficheros y sin configuración por entorno. Todo se inyecta por parámetros
(incluido el reloj, que es explícito por diseño).

En Lovable, `NPM_TOKEN` se declara en
**Workspace Settings → Build Secrets** (no en los secretos de runtime): sólo así
está disponible durante `npm install`.

## 4. Pipeline de CI

### GitHub Actions

```yaml
name: ci
on: [push, pull_request]

jobs:
  build:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: read          # imprescindible para @pelayo2010/*
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
          registry-url: https://registry.npmjs.org
          scope: "@pelayo2010"
      - run: npm ci
        env:
          NPM_TOKEN: ${{ secrets.NPM_TOKEN }}
      - run: npm run build
      - run: npm test
```

- Si el Core vive en la **misma** organización, `secrets.GITHUB_TOKEN` basta y
  no hace falta automation token.
- Si vive en **otra** organización, hace falta un automation token en
  `secrets.NPM_TOKEN`.

### GitLab CI

```yaml
build:
  image: node:20
  before_script:
    - echo "@pelayo2010:registry=https://registry.npmjs.org" > .npmrc
    - echo "//registry.npmjs.org/:_authToken=${NPM_TOKEN}" >> .npmrc
  script:
    - npm ci && npm run build
  variables:
    NPM_TOKEN: $NPM_TOKEN   # variable protegida y enmascarada
```

### Vercel / Netlify

`.npmrc` versionado (§1) + variable de entorno `NPM_TOKEN` en el panel del
proyecto, marcada para **build**.

## 5. Build secrets necesarios

| Secreto | Ámbito | Contenido | Rotación |
| --- | --- | --- | --- |
| `NPM_TOKEN` | build / CI | Automation token de npmjs: permiso de lectura (+ `repo` si privado) | 90 días |

Un único secreto. Es de **build**, no de runtime: nunca debe llegar al bundle del
cliente ni exponerse como `VITE_*`/`NEXT_PUBLIC_*`.

## 6. Comprobación en PetMind

```bash
npm ls @pelayo2010/recommendation-engine @pelayo2010/hub-trust @pelayo2010/types
node -e "import('@pelayo2010/hub-trust').then(m => console.log(Object.keys(m).length, 'exports'))"
```

Requisitos del proyecto: Node ≥ 20, ESM y `moduleResolution: "NodeNext"` o
`"Bundler"`. Ningún `file:`, ningún `npm link`, ninguna carpeta `vendor/`: si
aparece alguno, la integración está mal hecha.

La migración funcional (sustituir el Hub interno por el motor del Core en modo
sombra) está descrita en `PETMIND_MIGRATION_GUIDE.md`; este documento cubre
únicamente la instalación.