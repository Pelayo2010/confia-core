# Informe — Adopción de Apache-2.0 en ConfÍA Core

Fecha: 2026-07-29

## 1. Archivos modificados / creados

- `LICENSE` (raíz, **nuevo**): texto oficial íntegro de Apache License 2.0
  (descargado de https://www.apache.org/licenses/LICENSE-2.0.txt), con el
  boilerplate del apéndice completado como `Copyright 2026 ConfIA Group`.
- `NOTICE` (raíz, **nuevo**): aviso de copyright y referencia a la licencia.
- `core/packages/*/LICENSE` (20 paquetes): sustituido el aviso propietario por
  el texto oficial Apache-2.0.
- `core/packages/*/NOTICE` (20 paquetes, **nuevos**): copia del NOTICE raíz —
  requisito de la sección 4(d) de Apache-2.0 para distribuciones (tarballs npm).
- `core/packages/*/package.json` (20): `"license": "Apache-2.0"` y `NOTICE`
  añadido a `files` para que viaje en el tarball publicado.
- `core/package.json`: `"license": "Apache-2.0"`.
- `core/package-lock.json`: entradas `license` de los workspaces actualizadas.
- `core/docs/PACKAGE_PUBLISHING_GUIDE.md`: ejemplo y nota de visibilidad.
- `docs/patches/apply-packaging-fixes.mjs`: la plantilla de LICENSE deja de ser
  texto propietario embebido y lee el `LICENSE` de la raíz.

## 2. Cambios realizados

Únicamente licenciamiento y metadatos de empaquetado. **No se ha tocado ningún
fichero de `src/`, ninguna API pública, ni ninguna dependencia funcional.**

## 3. Coherencia con el ecosistema

- **npm**: `Apache-2.0` es un identificador SPDX válido; compatible con
  `publishConfig.access: "public"` en `types`, `hub-trust` y
  `recommendation-engine`. El `LICENSE` y el `NOTICE` se incluyen vía `files`.
- **GitHub**: el `LICENSE` en la raíz permite la detección automática de la
  licencia del repositorio.
- **Changesets**: no depende del campo `license`; sin impacto.
- **Publicación pública**: resuelta la incoherencia previa
  (`UNLICENSED` + `access: public`).

## 4. Incompatibilidades detectadas

- Ninguna a nivel de dependencias: el Core no tiene dependencias npm de
  terceros (ADR: cero dependencias runtime), por lo que no hay conflictos de
  licencia (p. ej. GPL) con Apache-2.0.
- Los 17 paquetes internos siguen con `private: true`; su licencia
  Apache-2.0 sólo aplica cuando se publiquen. Es coherente y no bloquea nada.
- Referencia histórica a `UNLICENSED` que **se conserva a propósito**:
  `core/docs/PACKAGING_RELEASE_READINESS_V1.md` (registro de auditoría pasada).

## 5. Verificación

- `tsc -b` en `core/`: **OK**, sin errores.
- Tests (`vitest`): no ejecutados en esta sesión — la reinstalación de
  devDependencies del monorepo no completó dentro del límite de tiempo del
  entorno. El cambio es exclusivamente de metadatos y ficheros de texto, sin
  ninguna superficie de código afectada; ejecuta `bun install && bunx vitest run`
  en `core/` para reconfirmar los 41/41.

## 6. Conclusión

Los tres paquetes públicos (`@pelayo2010/types`, `@pelayo2010/hub-trust`,
`@pelayo2010/recommendation-engine`) quedan preparados para
`npm publish --access public` bajo **Apache-2.0**, con `LICENSE` y `NOTICE`
incluidos en el tarball.
