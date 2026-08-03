# IMPLEMENTATION_TYPES_V1 — Migración del Nivel 1 (`@pelayo2010/types`)

> **Rango normativo:** Registro de implementación (no normativo) · **Estado:** Vigente · **Registro:** `DOCUMENT_REGISTRY.md`
>
> **Fecha:** 2026-07-27 · **Responsable:** Propietario de la arquitectura de ConfÍA Core

## 1. Alcance ejecutado

Implementación del primer paquete real del Core, `@pelayo2010/types`, conforme al
alcance cerrado por **ADR-005** y al mandato de **ADR-004**. Ningún otro paquete
ha sido tocado.

## 2. Estructura creada

```text
core/packages/types/
├── src/
│   ├── branded.ts      Branded, Unbrand
│   ├── primitives.ts   UUID, Timestamp, ISODateString
│   ├── utility.ts      utilidades de tipo puras + vocabulario JSON
│   ├── error.ts        CoreError (ADR-004)
│   ├── result.ts       Result<T, E> y derivados (ADR-004)
│   └── index.ts        superficie pública única
├── tests/types.test.ts
├── package.json
├── tsconfig.json
└── README.md
```

## 3. Símbolos exportados (25)

| Módulo | Símbolos |
|---|---|
| `branded.ts` | `Branded`, `Unbrand` |
| `primitives.ts` | `UUID`, `Timestamp`, `ISODateString` |
| `utility.ts` | `DeepReadonly`, `DeepPartial`, `JsonPrimitive`, `JsonValue`, `JsonObject`, `Prettify`, `RequireKeys`, `OptionalKeys`, `NonEmptyArray`, `Maybe` |
| `error.ts` | `CoreError`, `CoreErrorCode`, `CoreErrorDetails`, `CoreErrorOf` |
| `result.ts` | `Ok`, `Err`, `Result`, `AsyncResult`, `ResultValue`, `ResultError` |

Todos se reexportan desde `src/index.ts` con `export type`. No hay exports
privados ni rutas profundas: `exports` del paquete expone únicamente `.`.

## 4. Verificaciones

| Verificación | Resultado | Evidencia |
|---|---|---|
| `tsc -b` (raíz del workspace) | **OK**, exit 0 | build incremental de los 18 paquetes |
| Cero runtime | **OK** | los 6 `.js` emitidos en `dist/` contienen sólo comentarios y `export {}` |
| Cero dependencias externas | **OK** | `package.json` sin `dependencies`/`devDependencies` |
| Cero dependencias entre paquetes | **OK** | los únicos `import type` son relativos internos (`./*.js`) |
| Sin valores de runtime | **OK** | no hay `class`, `function`, `const` exportado ni `enum` |
| Lint (`eslint packages/types`) | **OK**, exit 0, sin hallazgos | — |
| Tests | **No ejecutados** — ver incidencia I-01 | comprobación equivalente ejecutada a mano (§5) |

## 5. Incidencias

**I-01 — El runner de tests no está instalado.** `core/vitest.config.ts` existe
desde el bootstrap, pero `vitest` no figura en `core/package.json` ni está
instalado, de modo que `packages/types/tests/types.test.ts` no puede ejecutarse.
Instalarlo sería introducir una dependencia nueva, prohibido por las
restricciones de esta fase, por lo que **no se ha instalado** y la incidencia
queda registrada.

Mitigación aplicada: se ejecutó fuera del repositorio un script equivalente al
test (mismos tipos, mismas aserciones) con el runtime disponible; las cuatro
comprobaciones pasaron (marcado nominal de primitivos, serializabilidad de
`CoreError`, discriminación de `Result` por `ok`, utilidades de tipo). El
fichero de test queda en el repositorio para ejecutarse cuando se resuelva I-01.

**Desviaciones de diseño:** ninguna. No ha aparecido ninguna necesidad que
contradiga un ADR.

## 6. Cumplimiento de ADR

| ADR | Cumplimiento |
|---|---|
| **ADR-004** | `CoreError` es una estructura serializable, sin `class ... extends Error` ni stack trace; `Result<T, E>` con `E = CoreError` por defecto. La lista literal de variantes queda fuera por el recorte expreso de ADR-004 §3: `code` es una cadena abierta y `CoreErrorOf<C>` permite estrecharla donde corresponda. |
| **ADR-005** | Sólo vocabulario estructural + núcleo de error. Sin modelos de dominio, DTOs, contratos, puertos ni validadores. Cero dependencias. Criterio de admisión triple respetado. |
| **ADR-001** | No se adelanta `@pelayo2010/contracts`: no hay DTOs, eventos ni catálogo de códigos de frontera. |
| **ADR-002** | Ninguna validación en runtime; la frontera sigue en `adapters`. |
| **ADR-003** | Ningún modelo de dominio, entidad ni value object. |
| **ADR-007** | El paquete permanece en `0.0.0`, interno, sin publicar. |

## 7. Archivos modificados

| Archivo | Cambio |
|---|---|
| `core/packages/types/src/branded.ts` | Nuevo |
| `core/packages/types/src/primitives.ts` | Nuevo |
| `core/packages/types/src/utility.ts` | Nuevo |
| `core/packages/types/src/error.ts` | Nuevo |
| `core/packages/types/src/result.ts` | Nuevo |
| `core/packages/types/src/index.ts` | Reescrito con la superficie pública |
| `core/packages/types/tests/types.test.ts` | Nuevo |
| `core/packages/types/package.json` | Script `test` apuntado al runner del workspace |
| `core/packages/types/README.md` | Actualizado con estructura y símbolos |
| `core/docs/IMPLEMENTATION_TYPES_V1.md` | Nuevo — este informe |

## 8. Confirmación expresa

- No se ha modificado ningún otro paquete del Core.
- No se ha creado ni alterado ninguna ADR; no hay cambios arquitectónicos.
- No se han introducido dependencias nuevas.
- No se ha adelantado `@pelayo2010/contracts`.
- No se ha modificado el Core de Nokai ni ningún proyecto externo.
