# IMPLEMENTATION_IDENTITY_V1.md — Implementación del Nivel 3: `@pelayo2010/identity`

> **Rango normativo:** Informe de implementación (no normativo) · **Estado:** Vigente · **Registro:** `DOCUMENT_REGISTRY.md`

- **Fecha:** 2026-07-27
- **Alcance:** implementación de `core/packages/identity` conforme al Architecture
  Freeze v1. No modifica ADRs, ni otros paquetes, ni el Core de Nokai.

---

## 1. Elementos localizados en el origen y decisión de propiedad

Fuente única: `SOURCE_READ_N1_NOKAI_PROJECT.md` §2 (fila «Puertos» y fila de
modelos, L100-104 y L162), correspondiente a
`src/core/identity/identityPort.ts` (60 líneas) y
`src/core/identity/relationshipAuthorizationPort.ts`.

| Elemento en origen | Clasificación | Propietario semántico (ADR-003) | Acción |
|---|---|---|---|
| `CoreIdentity` | **Entidad** (identidad propia `id`) | `identity` | **Migrado** |
| `CoreRole` | **Value object** | `identity` (ver §2) | **Migrado** |
| Estado / perfil de la identidad | **Value object** | `identity` | **Migrado** (`IdentityStatus`, `IdentityProfile`) |
| Identificador de identidad | **Tipo estructural** | `identity` | **Migrado** (`IdentityId`, `IdentityRef`) |
| `IdentityPort` | Puerto (contrato) | `ports` | **No migrado** — ya implementado en Nivel 2; aquí sólo se fija su genérico |
| `AuthenticationPort` | Puerto | `authentication` | **No migrado** |
| `AuthorizationPort` | Puerto | `authorization` | **No migrado** |
| `relationshipAuthorizationPort.ts` | Puerto | `relationship-authorization` | **No migrado** |
| `CoreSession` | Entidad | **Ambiguo** (`authentication` vs `session`) | **No migrado** — ver incidencia I-01 |
| `sessionModel.ts` (`UniversalSession`, VOs) | Agregado + VOs | `session` | **No migrado** |
| `framework/errors.ts` (jerarquía de excepciones) | Servicio/runtime | — | **No migrado** — incompatible con ADR-004 (§3.2 del informe de origen) |

No se ha identificado **ningún servicio de dominio ni política** perteneciente a
Identity en el origen: `identityPort.ts` es un fichero exclusivamente de
contratos. Por tanto este paquete no emite runtime alguno.

## 2. Justificación de la ubicación de `CoreRole`

El origen declara `CoreRole` dentro del módulo `identity`. Mantenerlo aquí es
además lo único compatible con la jerarquía de ADR-003
(`identity → authentication → authorization → …`, sólo aristas descendentes):
si el rol viviera en `authorization`, la entidad `CoreIdentity` generaría una
arista ascendente `identity → authorization`, prohibida. `identity` define **qué
roles porta una identidad**; **no** define políticas ni decisiones de
autorización, que siguen siendo propiedad de `authorization`.

## 3. Símbolos exportados (10, todos `export type`)

`IdentityId`, `IdentityRef`, `CoreRole`, `CoreRoleName`, `CoreIdentity`,
`IdentityStatus`, `IdentityProfile`, `CoreIdentityPort`, `IdentityError`,
`IdentityErrorCode`.

## 4. Verificaciones ejecutadas

| Verificación | Comando | Resultado |
|---|---|---|
| Typecheck / build | `npx tsc -b --force` | Exit 0, sin diagnósticos |
| ESLint | `npx eslint packages/identity` | Exit 0, cero avisos |
| Emisión JS | inspección de `packages/identity/dist/*.js` | 6/6 ficheros contienen únicamente `export {};` — **no existe ninguna emisión distinta que justificar** |
| Imports | inspección de `packages/identity/src/**` | 7 imports, **todos `import type`**; externos: 0; fuera de `@pelayo2010/types` + `@pelayo2010/ports` + relativos: 0 |
| Ciclos | `tsc -b` con project references | Sin ciclos; aristas `identity → types` e `identity → ports` |

## 5. Conformidad con las reglas de importación

R-1 (aristas permitidas), R-2, R-3, R-5, R-6, R-7a, R-8, R-9 y R-10 (`import
type` en el 100 % de los imports): sin violaciones.

## 6. Incidencias

- **I-01 — CERRADA (2026-07-27) en `IMPLEMENTATION_AUTHENTICATION_V1.md` §2:
  `CoreSession` pertenece a `authentication`.** Texto original: el origen declara
  `CoreSession` en `identity/identityPort.ts`, pero se trata de una sesión de
  autenticación, no de la sesión de entrenamiento (`session/sessionModel.ts`,
  `UniversalSession`). Los candidatos son `authentication` y `session`; ADR-003
  no nombra este modelo. **No se ha implementado aquí** y no se ha improvisado
  ninguna asignación: la decisión corresponde al nivel de `authentication`. Si
  al implementarlo persiste la ambigüedad, procede abrir una ADR por el
  disparador T-x de `ADR_INDEX.md`.
- **I-02 — Resolución de especificadores internos** (heredada del Nivel 2): se
  hace por *project reference* + `paths` hacia `../<pkg>/dist/index.d.ts`, sin
  declarar `dependencies`, coherente con ADR-007 Fase 0.
- **I-03 — `vitest` no instalado** (heredada del Nivel 1): la validación se hace
  por typecheck y por inspección de la emisión.

Ninguna incidencia constituye contradicción con un ADR aceptado.

## 7. Confirmación de conformidad

- **ADR-001:** no se crea ni se adelanta `@pelayo2010/contracts`; no hay DTOs ni
  contratos compartidos en este paquete.
- **ADR-002:** cero validación runtime y cero dependencias de runtime; la
  validación permanece en `adapters`.
- **ADR-003:** `identity` actúa como raíz y propietario único de `CoreIdentity`,
  `CoreRole` y su vocabulario; no contiene modelos de otros dominios; no hay
  aristas ascendentes.
- **ADR-004:** los errores son códigos sobre `CoreError`; no hay clases ni
  excepciones; la jerarquía `FrameworkError` del origen no se migra.
- **ADR-005:** no se ha añadido ningún símbolo a `@pelayo2010/types`; el paquete no
  ha sido modificado.
- **ADR-006:** toda la trazabilidad procede de la lectura autorizada registrada
  en `SOURCE_READ_N1_NOKAI_PROJECT.md`; el origen no se ha modificado.
- **ADR-007:** versión `0.0.0`, sin publicación; Fase 0 intacta.

No se introduce ninguna decisión arquitectónica nueva.