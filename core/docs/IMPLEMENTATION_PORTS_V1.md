# IMPLEMENTATION_PORTS_V1.md — Implementación del Nivel 2: `@pelayo2010/ports`

> **Rango normativo:** Informe de implementación (no normativo) · **Estado:** Vigente · **Registro:** `DOCUMENT_REGISTRY.md`

- **Fecha:** 2026-07-27
- **Alcance:** implementación de `core/packages/ports` conforme al Architecture
  Freeze v1. No modifica ADRs, ni otros paquetes, ni el Core de Nokai.

---

## 1. Inventario de puertos y trazabilidad

| Puerto | Origen en Nokai Project | Responsabilidad | Propietario semántico (ADR-003) | Dependencias |
|---|---|---|---|---|
| `IdentityPort` | `src/core/identity/identityPort.ts` | Lectura de la identidad actual y por referencia | `identity` | `@pelayo2010/types` |
| `AuthenticationPort` | `identityPort.ts` L42-46 | Inicio/fin/refresco de sesión | `authentication` | `@pelayo2010/types` |
| `AuthorizationPort` | `identityPort.ts` L55-60 | Comprobación de permisos y roles | `authorization` | `@pelayo2010/types` |
| `RelationshipAuthorizationPort` | `src/core/identity/relationshipAuthorizationPort.ts` | Autorización derivada de relación entre actores | `relationship-authorization` | `@pelayo2010/types` |
| `SessionRepositoryPort` | `src/core/session/sessionRepositoryPort.ts` | Persistencia y consulta de sesiones | `session` | `@pelayo2010/types` |
| `StoragePort` | `src/core/storage/storagePort.ts` | Objetos binarios: subida, descarga, borrado, URL firmada | `storage` | `@pelayo2010/types` |
| `RealtimePort` | `src/core/realtime/realtimePort.ts` | Publicación/suscripción en tiempo real | `realtime` | `@pelayo2010/types` |
| `VisionPort` | `src/core/vision/visionPort.ts` | Análisis de fotograma o secuencia | `vision` | `@pelayo2010/types` |
| `JointCuePort` | `src/core/vision/jointCuePort.ts` | Indicación técnica por articulación | `vision` | `@pelayo2010/types` |

Los nueve puertos corresponden exactamente a los 7 ficheros `*Port.ts`
inventariados en `SOURCE_READ_N1_NOKAI_PROJECT.md` §2 (fila «Puertos»); dos de
ellos agrupan tres interfaces en un único fichero de origen.

### Criterio aplicado a los modelos de dominio

Los modelos citados por el origen (`CoreIdentity`, `CoreSession`, `CoreRole`,
`UniversalSession`, tipos de pose) **no se definen aquí**: por ADR-003 tienen
dueño semántico en su paquete de dominio, y por ADR-005 no pueden elevarse a
`types`. Entran en las firmas como **parámetros genéricos** (`TIdentity`,
`TSession`, `TRole`, `TRelationship`, `TFrame`, `TAnalysis`, `TCue`). Esto no es
una decisión de arquitectura nueva: es la única forma de expresar la firma sin
violar la propiedad semántica ni adelantar `@pelayo2010/contracts` (ADR-001).

## 2. Símbolos exportados (24, todos `export type`)

- Comunes: `PortResult`, `SortDirection`, `PageRequest`, `Page`, `Subscription`,
  `PortToken`, `ActorId`
- Identidad: `IdentityPort`, `AuthenticationCredentials`, `AuthenticationPort`,
  `AuthorizationQuery`, `AuthorizationPort`
- Relación: `RelationshipAuthorizationQuery`, `RelationshipAuthorizationPort`
- Sesión: `SessionQuery`, `SessionRepositoryPort`
- Almacenamiento: `StorageObjectRef`, `StorageObjectMetadata`,
  `StorageUploadOptions`, `StoragePort`
- Tiempo real: `RealtimeMessage`, `RealtimeListener`, `RealtimePort`
- Visión: `VisionPort`, `JointCueQuery`, `JointCuePort`

## 3. Verificaciones ejecutadas

| Verificación | Comando | Resultado |
|---|---|---|
| Typecheck / build | `npx tsc -b --force` | Exit 0 |
| ESLint | `npx eslint packages/ports` | Exit 0, cero avisos |
| Emisión JS | inspección de `packages/ports/dist/*.js` | 8/8 ficheros contienen únicamente `export {};` |
| Imports | inspección de `packages/ports/src/**` | 10 imports, todos `import type`; externos: 0; no-`@pelayo2010/types`: 0 |
| Ciclos | `tsc -b` con project references | Sin ciclos; única arista `ports → types` |

## 4. Conformidad con las reglas de importación

R-1 (arista `ports → types` permitida), R-2, R-3, R-5, R-6, R-7a, R-8, R-9 y
R-10 (`import type` en el 100 % de los imports): sin violaciones.

## 5. Incidencias

- **I-01 — Resolución del especificador `@pelayo2010/types`.** El workspace no tiene
  `node_modules` enlazado, y `IMPORT_RULES.md` R-4 exige que el `dependencies` de
  `ports` esté **vacío**. Para respetar R-4 al pie de la letra no se ha declarado
  la dependencia en `package.json`; la resolución se hace por *project reference*
  y `paths` en `packages/ports/tsconfig.json` hacia `../types/dist/index.d.ts`.
  Es coherente con ADR-007 Fase 0 (workspace interno, sin publicación). Cuando se
  active la Fase 1 habrá que decidir cómo se declara la dependencia interna sin
  contradecir R-4; **no se resuelve aquí**.
- **I-02 — `vitest` no instalado** (ya registrada en el nivel 1). La verificación
  se ha hecho por typecheck y por inspección de la emisión.

Ninguna incidencia constituye contradicción con un ADR aceptado.

## 6. Confirmación de conformidad

- **ADR-001:** no se crea ni se adelanta `@pelayo2010/contracts`; no hay DTOs de
  integración ni contratos versionados en este paquete.
- **ADR-003:** ningún modelo de dominio se define aquí; la propiedad semántica se
  preserva mediante genéricos.
- **ADR-004:** toda operación devuelve `AsyncResult<T>` = `Promise<Result<T, CoreError>>`;
  no se lanzan ni se definen excepciones.
- **ADR-005:** no se ha añadido ningún símbolo a `@pelayo2010/types`; el paquete no
  ha sido modificado.
- **ADR-006:** la trazabilidad procede exclusivamente de la lectura autorizada
  registrada en `SOURCE_READ_N1_NOKAI_PROJECT.md`; el origen no se ha modificado.
- **ADR-007:** versión `0.0.0`, sin publicación, Fase 0 intacta.

No se introduce ninguna decisión arquitectónica nueva.