# IMPLEMENTATION_KERNEL_V1.md — Migración de `@pelayo2010/kernel`

> **Rango normativo:** Registro de implementación (no normativo) · **Estado:** Vigente · **Registro:** `DOCUMENT_REGISTRY.md`

- **Fecha:** 2026-07-27
- **Alcance:** implementar `core/packages/kernel` según `B04_BOUNDARY_RESOLUTION.md` §3.2.
- **Origen (ADR-006, solo lectura):** `Nokai Project` (`104f5401-3b9d-4246-b975-921807c54eac`).
- **No hace:** no toca paquetes ya implementados, ni ADR, ni documentación normativa, ni el Core de Nokai.

## 1. Inventario de elementos migrados

| # | Símbolo(s) | Origen (fichero · líneas) | Destino | Clasificación | Motivo de pertenencia |
|---|---|---|---|---|---|
| 1 | `LifecycleState`, `Lifecycle`, `LIFECYCLE_HOOKS`, `LifecycleHook` | `framework/lifecycle.ts` L12-17, L45-54 | `src/lifecycle.ts` | Contrato | C-2: el ciclo de vida es contrato de composición reutilizado por Kernel y Modules (B04 A-4) |
| 2 | `LIFECYCLE_TRANSITIONS`, `canTransition` | `framework/lifecycle.ts` L20-31 | `src/lifecycle.ts` | Helper puro | Grafo de transiciones: decisión estructural sin estado ni `throw` |
| 3 | `SemVer` | `framework/version.ts` L11-19 | `src/version.ts` | Contrato | C-2 / B04 A-5: identidad de composición de capacidades y módulos |
| 4 | `isStable`, `compareSemVer` | `framework/version.ts` L47-49, L60-94 | `src/version.ts` | Helper puro | Comparación total determinista, sin I/O ni excepciones |
| 5 | `KernelErrorCode`, `KernelError` | `framework/kernel/KernelError.ts`; uso en `Kernel.ts` L90-107, L165-183 | `src/errors.ts` | Contrato | B04 A-3: códigos `CoreErrorOf<'KERNEL_*'>` en lugar de clases |
| 6 | `CapabilityId`, `CapabilityVersion`, `CapabilityKey`, `CapabilityDescriptor`, `CapabilityProvider`, `Capability`, `RegisterOptions` | `framework/capabilities/types.ts` L10-35 | `src/capability.ts` | Contrato | C-2: unidad de composición registrada en el `KernelContext` |
| 7 | `toCapabilityKey` | `framework/capabilities/types.ts` L37-39 | `src/capability.ts` | Helper puro | Composición literal de clave; sin estado ni validación |
| 8 | `CapabilityRegistry`, `CapabilityResolver` | `framework/capabilities/` (uso en `Kernel.ts` L66-67) | `src/capability.ts` | Contrato (interfaz) | C-2: registro del propio Kernel; implementación → `runtime` (D-K3) |
| 9 | `KernelId`, `ComponentId`, `KernelState`, `KernelComponentDescriptor`, `KernelComponent`, `KernelContext`, `KernelOptions` | `framework/kernel/types.ts` L17-58 | `src/kernel.ts` | Contrato | C-2: contratos de composición del Core |
| 10 | `Kernel`, `KernelComponentRecord` | `framework/kernel/Kernel.ts` L47-217 | `src/kernel.ts` | Contrato (interfaz) | C-2: orquestación determinista del grafo; implementación → `runtime` (D-K5) |
| 11 | `ModuleId`, `ModuleDescriptor`, `ModuleContext`, `Module`, `ModuleState`, `ModuleRecord` | `framework/modules/types.ts` L22-54 | `src/module.ts` | Contrato | C-2: composición de mayor nivel que `KernelComponent` |
| 12 | `ModuleRegistry`, `ModuleManager` | `framework/modules/ModuleRegistry.ts`, `ModuleManager.ts` | `src/module.ts` | Contrato (interfaz) | C-2: ordenación topológica = composición (D-K7) |
| 13 | `KernelBuilder` | `framework/kernel/KernelBuilder.ts` L12-50 | `src/builder.ts` | Contrato de builder puro | B04 A-7: el origen declara «sin side effects» (L4-5) |

Cobertura: las **once filas** de `B04_BOUNDARY_RESOLUTION.md` §3.2 quedan cubiertas
por estas trece entradas (algunas filas del B04 se dividen en más de un fichero).

## 2. Elementos NO migrados (con evidencia)

| Elemento | Origen | Motivo | Propietario |
|---|---|---|---|
| `assertTransition` | `framework/lifecycle.ts` L33-39 | `throw new InvalidStateError` | `runtime` (B04 §3.3, A-4) |
| `parseSemVer`, `isValidSemVer` | `framework/version.ts` L24-44 | Validación de entrada + `throw VersionError` | `adapters` (ADR-002, ADR-004) |
| `createKernel` | `framework/kernel/KernelBuilder.ts` L52-54 | Instancia (`new Kernel`), efecto de construcción | `runtime` |
| Implementación de clase `KernelBuilder` | `KernelBuilder.ts` L13-18 | Arrays mutables privados | `runtime` |
| Implementación de clase `Kernel` | `Kernel.ts` L47-217 | `Map` interno, estado, `throw` | `runtime` |
| Clases `CapabilityRegistry` / `CapabilityResolver` / `ModuleRegistry` / `ModuleManager` | `capabilities/`, `modules/` | Estado mutable y excepciones | `runtime` |
| `logger`, `metrics` en `KernelContext`/`KernelOptions` | `kernel/types.ts` L44, L48, L54, L57 | Telemetría | `observability` (B04 §3.4) |
| `events` en `ModuleContext` | `modules/types.ts` L37 | Bus de eventos | `event-bus` (B04 §3.5) |
| `LIFECYCLE_STATES` | `framework/constants.ts` L14-20 | Duplicado literal de `LifecycleState` | No migrable (B04 §3.2) |

## 3. Divergencias respecto al origen

| Ref. | Divergencia | Justificación |
|---|---|---|
| D-K1 | `parseSemVer`/`isValidSemVer` fuera del paquete | ADR-002 (validación en frontera) y ADR-004 (sin `throw`) |
| D-K2 | `compareSemVer(a: SemVer, b: SemVer)`; el origen aceptaba `string` | Aceptar `string` obligaba a parsear (validación) dentro de `kernel` |
| D-K3 | Registro y resolutor de capacidades como **interfaces** con `Result` | Regla de desempate B04 §2: contrato → `kernel`, estado → `runtime`; ADR-004 |
| D-K4 | `KernelContext` sin `logger` ni `metrics` | B04 §3.4: telemetría es de `observability`; además no es dependencia permitida |
| D-K5 | `Kernel` como interfaz; operaciones devuelven `Result<…, KernelError>` | ADR-004: el Core no lanza excepciones |
| D-K6 | `ModuleContext` sin `logger`, `events` ni `metrics` | B04 §3.4 y §3.5 |
| D-K7 | `ModuleRegistry`/`ModuleManager` como interfaces | Igual que D-K3 |
| D-K8 | `KernelBuilder` como contrato fluido; `build(): Result<Kernel, KernelError>` | El estado acumulado y la instanciación son C-3 |
| D-K9 | Errores como códigos `KERNEL_*` en lugar de clases; sin prefijo `NOKAI_CORE` | ADR-004 y ADR-007 |
| D-K10 | `MaybePromise<void>` del origen se expresa como `void \| Promise<void>` | `@pelayo2010/types` no exporta `MaybePromise` (ADR-005, alcance cerrado) |

Ninguna divergencia contradice B-04 ni un ADR: todas derivan de aplicarlos.

## 4. Símbolos exportados (superficie pública)

**Tipos e interfaces (37):** `LifecycleState`, `LifecycleHook`, `Lifecycle`,
`SemVer`, `KernelErrorCode`, `KernelError`, `CapabilityId`, `CapabilityVersion`,
`CapabilityKey`, `CapabilityDescriptor`, `CapabilityProvider`, `Capability`,
`RegisterOptions`, `CapabilityRegistry`, `CapabilityResolver`, `KernelId`,
`ComponentId`, `KernelState`, `KernelComponentDescriptor`, `KernelComponent`,
`KernelComponentRecord`, `KernelContext`, `KernelOptions`, `Kernel`, `ModuleId`,
`ModuleDescriptor`, `ModuleContext`, `Module`, `ModuleState`, `ModuleRecord`,
`ModuleRegistry`, `ModuleManager`, `KernelBuilder`.

**Valores (5):** `LIFECYCLE_TRANSITIONS`, `LIFECYCLE_HOOKS`, `canTransition`,
`isStable`, `compareSemVer`, `toCapabilityKey`.

## 5. Verificaciones

| Verificación | Comando | Resultado |
|---|---|---|
| Compilación | `npx tsc -b --force` (raíz `core/`) | **exit 0**, sin diagnósticos |
| Lint | `npx eslint packages/kernel` | **exit 0**, cero avisos |
| Imports | Revisión de los 8 ficheros de `src/` | Única dependencia: `@pelayo2010/types`, siempre `import type`. Cero imports externos. Cero imports hacia `runtime`, `observability`, `metrics`, `event-bus`, `adapters` |
| Dependencias circulares | Grafo interno `index → {lifecycle, version, errors, capability, kernel, module, builder}`; `capability → {errors, version}`; `kernel → {capability, errors, lifecycle, version}`; `module → {capability, errors, lifecycle, version}`; `builder → {capability, errors, kernel}` | **Acíclico** |
| Emisión JS | Inspección de `packages/kernel/dist/*.js` | `builder.js`, `errors.js`, `kernel.js`, `module.js` → sólo `export {};`. `lifecycle.js`, `version.js`, `capability.js`, `index.js` → emiten exclusivamente constantes inmutables y funciones puras |
| Side-effects | Inspección de la emisión | Cero I/O, cero `process.env`, cero temporizadores, cero `new`, cero `throw` |
| Estado mutable | Inspección de la emisión | Cero variables mutables a nivel de módulo; `LIFECYCLE_TRANSITIONS` es `const` con tipo `readonly` |

**Justificación de la emisión distinta de `export {};`** (exigida por el encargo):
`lifecycle.ts` (grafo de transiciones + `canTransition` + `LIFECYCLE_HOOKS`),
`version.ts` (`isStable`, `compareSemVer`) y `capability.ts` (`toCapabilityKey`)
contienen exclusivamente **contratos del kernel y helpers puros y deterministas**,
nunca infraestructura. Precedente aceptado: `@pelayo2010/relationship-authorization`
§`policy.ts`. Eliminarlos trasladaría decisiones de composición a `adapters`,
contradiciendo B04 §3.2.

## 6. Incidencias

| Ref. | Incidencia | Severidad | Estado |
|---|---|---|---|
| I-20 | El origen acopla `KernelContext` y `ModuleContext` a `KernelLogger` y `MetricsSink`. Al implementar `@pelayo2010/observability` habrá que decidir **cómo** se inyecta la telemetría sin que `kernel` dependa de ella (composición en `runtime` o genérico en el contexto). | Media | Abierta — no bloquea `kernel` |
| I-21 | `SemVer` no puede construirse dentro del Core: `parseSemVer` vive en `adapters`. Todo consumidor de `kernel` recibe `SemVer` ya construido. | Baja | Abierta por diseño (ADR-002) |
| I-22 | El origen no define códigos de error para capacidades y módulos (usaba clases genéricas). Se han añadido `KERNEL_CAPABILITY_*` y `KERNEL_MODULE_*` por necesidad de los contratos con `Result`. | Baja | Registrada; sin contradicción con ADR-001 (catálogo de frontera aparte) |

Cero incidencias bloqueantes. Cero contradicciones detectadas con B-04 o con ADR.

## 7. Conformidad

| Norma | Conformidad | Evidencia |
|---|---|---|
| ADR-001 | ✅ | No se crea `contracts`; no se exportan DTOs ni catálogo de códigos de frontera |
| ADR-002 | ✅ | Cero validación runtime; `parseSemVer` y guards excluidos |
| ADR-003 | ✅ | Propietario único por elemento; ningún modelo de dominio reubicado |
| ADR-004 | ✅ | Cero clases de error, cero `throw`; `KernelError = CoreErrorOf<'KERNEL_*'>`; operaciones con `Result` |
| ADR-005 | ✅ | No se añade nada a `@pelayo2010/types`; se consume sólo su vocabulario |
| ADR-006 | ✅ | Lectura del origen limitada a `Nokai Project`, sólo lectura |
| ADR-007 | ✅ | Nombre `@pelayo2010/kernel`; prefijo `NOKAI_CORE` descartado |
| `B04_BOUNDARY_RESOLUTION.md` §3.2 | ✅ | Las once filas migradas; nada de §3.3, §3.4 ni §3.5 ha entrado en el paquete |