# CORE_PACKAGE_ARCHITECTURE.md — ConfÍA Core

> **Rango normativo:** Normativo en grafo y vocabulario (subordinado a las ADR aceptadas) · **Estado:** Vigente · **Registro:** `DOCUMENT_REGISTRY.md`

Documento **exclusivamente arquitectónico**. No implementa nada, no migra código,
no crea ni elimina paquetes. Es la referencia oficial para todas las migraciones
futuras del Core.

Estado en el momento de redacción:

- `@pelayo2010/types` existe y está vacío (ningún tipo actual cumple los criterios de independencia).
- `@pelayo2010/ports` existe y está vacío.
- `@pelayo2010/contracts` **no existe** en el repositorio; se analiza aquí como figura
  conceptual porque aparece en la discusión de arquitectura pendiente.

---

## 1. Vocabulario previo: tipos, contratos, DTOs, interfaces y modelos

Sin este vocabulario cerrado, cualquier decisión sobre `types` vs `ports` vs
`contracts` es arbitraria.

| Concepto | Definición operativa | Ejemplo | Dueño natural |
| --- | --- | --- | --- |
| **Tipo compartido** | Alias, unión, literal o utilidad estructural sin semántica de negocio ni comportamiento. | `UUID`, `ISODateString`, `Result<T, E>`, `Paginated<T>` | `types` |
| **Modelo de dominio** | Entidad con identidad y reglas semánticas del negocio ConfÍA. | `Identity`, `Session`, `Relationship` | El paquete de dominio dueño (`identity`, `session`, …) |
| **DTO** | Forma de datos que cruza una frontera (red, storage, evento). Serializable, versionable, sin métodos. | `CreateSessionRequest`, `VisionAnalysisPayload` | `contracts` (si existiese) o el `ports` de esa frontera |
| **Contrato** | Acuerdo estable entre dos partes: DTO + semántica + versión + errores posibles. | "el evento `session.created` v1 lleva estos campos" | `contracts` |
| **Puerto (interfaz pública)** | Interfaz de comportamiento que el Core requiere u ofrece, expresada como firmas de métodos. | `StoragePort`, `NotificationPort`, `ClockPort` | `ports` |

Regla mnemotécnica:

```text
types     = "cómo se escriben los datos"
contracts = "qué datos se intercambian y con qué semántica"
ports     = "qué operaciones existen y con qué firma"
adapters  = "cómo se cumplen esas operaciones con tecnología concreta"
```

---

## 2. Responsabilidad exacta de cada paquete

### 2.1 `@pelayo2010/types`

**Responsabilidad:** vocabulario estructural mínimo y universal del Core.
Es el único paquete que puede ser importado por absolutamente cualquier otro.

Puede contener:
- Alias primitivos con marca (`UUID`, `Email`, `ISODateString`).
- Utilidades genéricas de tipo (`DeepReadonly`, `Result`, `Maybe`, `Paginated`).
- Uniones técnicas transversales (`SortDirection`, `LogLevel` como tipo, no como enum con lógica).
- Type guards puros y triviales, si se acepta emitir runtime mínimo.

Nunca debe contener:
- Modelos de dominio ConfÍA (`User`, `Session`, `Pet`, `Relationship`).
- Interfaces de comportamiento (nada con métodos).
- DTOs de frontera ni esquemas de validación.
- React, Supabase, TanStack, Zod, ninguna dependencia externa.
- Constantes con significado de negocio ni lógica ejecutable relevante.

Criterio de admisión (los tres a la vez): (a) sin dependencias, (b) sin semántica
de negocio, (c) usado o usable por ≥2 paquetes del Core.

### 2.2 `@pelayo2010/ports`

**Responsabilidad:** frontera de comportamiento. Define **qué puede pedirse** al
exterior y **qué ofrece** el Core, sin decir cómo se hace.

Puede contener:
- `interface`s de puertos con firmas de métodos.
- Tipos de entrada/salida estrictamente ligados a esas firmas.
- Tipos de error de puerto (`StorageError` como unión discriminada).
- Símbolos/tokens de inyección para resolver implementaciones.

Nunca debe contener:
- Implementaciones (ni una sola, ni "por defecto", ni mocks de producción).
- Clientes HTTP, SDKs, Supabase, `fetch`, `window`, `process`.
- Lógica de negocio o de orquestación.
- Modelos de dominio propietarios de otro paquete (los importa, no los define).

### 2.3 `@pelayo2010/contracts` (paquete conceptual, hoy inexistente)

**Responsabilidad:** contratos versionados que cruzan procesos: payloads de
eventos, DTOs de API, formas persistidas. Su rasgo distintivo es la
**versionabilidad explícita** (`v1`, `v2`) y la serializabilidad.

Puede contener:
- DTOs de request/response y payloads de evento, con versión en el nombre o namespace.
- Esquemas de validación runtime si se decide adoptarlos (única concesión a una dependencia externa tipo Zod).
- Mapas de códigos de error de frontera.

Nunca debe contener:
- Interfaces con métodos (eso es `ports`).
- Lógica de negocio, adaptadores o acceso a red.
- Tipos internos no expuestos al exterior.

**Decisión NO tomada aquí:** si `contracts` debe crearse. Ver §8.

### 2.4 Resto de paquetes (resumen de frontera)

| Paquete | Responsabilidad | Nunca debe contener |
| --- | --- | --- |
| `kernel` | composición, ciclo de vida, registro de dependencias | acceso directo a tecnología concreta |
| `runtime` | ejecución, contexto de request/proceso | reglas de negocio |
| `config` | lectura y validación de configuración | secretos embebidos, lógica de dominio |
| `event-bus` | publicación/suscripción interna | payloads de dominio propios (los importa) |
| `metrics`, `observability` | telemetría | dependencias hacia dominio |
| `identity`, `authentication`, `authorization`, `relationship-authorization`, `session` | dominio de identidad y acceso | UI, SDKs externos |
| `vision`, `notifications`, `storage`, `realtime` | capacidades del Core | implementaciones de proveedor |
| `adapters` | única capa que conoce tecnología concreta | reglas de negocio; no puede ser importada por el Core |

---

## 3. Grafo de dependencias permitido

```text
                         ┌─────────────┐
                         │   types     │  (hoja absoluta, 0 deps)
                         └──────▲──────┘
                                │
        ┌───────────────┬───────┴───────┬────────────────┐
        │               │               │                │
   ┌────┴────┐    ┌─────┴─────┐   ┌─────┴─────┐   ┌──────┴──────┐
   │ config  │    │ contracts │   │  kernel   │   │   ports     │
   └────▲────┘    └─────▲─────┘   └─────▲─────┘   └──────▲──────┘
        │               │               │                │
        └───────┬───────┴───────┬───────┴────────┬───────┘
                │               │                │
          ┌─────┴─────┐   ┌─────┴─────┐   ┌──────┴──────┐
          │ infra:    │   │ identidad │   │ capacidades │
          │ event-bus │   │ identity  │   │ vision      │
          │ metrics   │   │ auth*     │   │ storage     │
          │ observab. │   │ session   │   │ realtime    │
          └───────────┘   └───────────┘   │ notificat.  │
                                          └──────▲──────┘
                                                 │
                                          ┌──────┴──────┐
                                          │  adapters   │  (hoja terminal)
                                          └─────────────┘
```

Lectura: las flechas apuntan **hacia lo importado**. `types` no importa nada;
`adapters` no es importado por nadie del Core.

### Matriz sintética

| Desde \ Hacia | types | contracts | ports | kernel/config/runtime | dominio | adapters |
| --- | --- | --- | --- | --- | --- | --- |
| `types` | — | ✗ | ✗ | ✗ | ✗ | ✗ |
| `contracts` | ✓ | — | ✗ | ✗ | ✗ | ✗ |
| `ports` | ✓ | ✓ | — | ✗ | ✗ | ✗ |
| `kernel`/`config`/`runtime` | ✓ | ✓ | ✓ | — | ✗ | ✗ |
| dominio y capacidades | ✓ | ✓ | ✓ | ✓ | ✓ (acíclico) | ✗ |
| `adapters` | ✓ | ✓ | ✓ | ✓ | ✓ | — |

### Dependencias prohibidas (sin excepción)

1. Cualquier import desde el Core hacia `adapters`.
2. Cualquier ciclo entre paquetes, incluso sólo de tipos.
3. `types` importando cualquier cosa, interna o externa.
4. `ports` importando SDKs, clientes o implementaciones.
5. Cualquier paquete del Core importando React, Radix, TanStack, Supabase o DOM.
6. Deep imports (`@pelayo2010/x/src/...`); sólo la superficie de `src/index.ts`.
7. Importar desde la app anfitriona (`src/`) hacia `core/`… y viceversa salvo por el entrypoint público.

---

## 4. Reglas de importación

- Un único entrypoint por paquete: `src/index.ts`, declarado en `exports`.
- Import de tipos siempre con `import type` cuando no se necesite runtime.
- Nada de re-exportar paquetes de terceros a través del Core (`export * from 'zod'` prohibido).
- Un paquete no re-exporta la superficie de otro para "abreviar": el consumidor
  importa del dueño real del tipo.
- Los nombres son estables: renombrar un export público es un cambio major.

---

## 5. Orden correcto de construcción del Core

Orden de build, y también orden recomendado de migración:

```text
1. types
2. contracts        (si se decide crearlo)
3. ports
4. config → kernel → runtime
5. event-bus → metrics → observability
6. identity → authentication → authorization → relationship-authorization → session
7. storage → notifications → realtime → vision
8. adapters
```

Cada nivel sólo puede compilar contra niveles anteriores. El grafo de
`tsconfig` project references debe reflejar exactamente esta lista.

---

## 6. Reglas para futuras migraciones

1. **Nada se migra sin dueño.** Antes de mover un símbolo, se identifica el paquete propietario según §1.
2. **Migración por hojas.** Se migra siempre desde `types` hacia arriba; nunca un paquete antes que sus dependencias.
3. **Prohibido migrar acoplamientos.** Si un tipo arrastra React, Supabase o UI, no se migra: se descarta o se refactoriza *en origen*, en otro sprint.
4. **Sin breaking changes silenciosos.** El origen mantiene su export hasta que todos los consumidores apunten al Core.
5. **Copia y verificación, no corte.** Fase 1 copia y compila; fase 2 redirige imports; fase 3 elimina el original.
6. **Un informe por migración**, en `core/docs/MIGRATION_<AMBITO>_REPORT.md`: migrado, descartado, dependencias, incidencias.
7. **Duda arquitectónica = parada.** Se documenta en este archivo (§8) y se espera decisión humana.
8. **Paquete vacío es un estado legítimo.** No se rellena un paquete para justificar su existencia.

---

## 7. Recomendación sobre `@pelayo2010/types`

**Recomendación: mantener `@pelayo2010/types`, con alcance estrictamente reducido a
vocabulario estructural, y NO crear `@pelayo2010/contracts` todavía.**

Argumentación frente a las cuatro opciones:

- **Fusionar con `contracts`** — rechazada. `contracts` es versionable y puede
  necesitar validación runtime; `types` debe ser una hoja de dependencia cero.
  Fusionarlos obliga a todo el Core a depender de la cadencia de versiones de los
  contratos externos. Además `contracts` hoy no existe: fusionar con un paquete
  inexistente es crear uno nuevo con otro nombre.
- **Integrar en `ports`** — rechazada. `ports` describe comportamiento y depende
  del vocabulario; si además lo define, cualquier paquete que sólo necesite `UUID`
  arrastra toda la superficie de puertos. Es la ruta más directa hacia ciclos.
- **Eliminar** — rechazada. Sin una hoja neutra, los tipos estructurales acaban
  duplicados en cada paquete o alojados en `kernel`, que pasaría a ser importado
  por todos y perdería su rol de composición.
- **Mantener** — aceptada. Coste marginal (el paquete ya existe y compila), y es
  el único diseño que preserva un grafo acíclico con una hoja de dependencia cero.

Condición explícita: si tras las tres primeras migraciones reales `types` sigue
vacío o con menos de ~5 símbolos genuinamente compartidos, se reabre la decisión.
Un paquete vacío es aceptable ahora; permanente, no.

Sobre el conflicto con `CORE_BOOTSTRAP_PLAN.md`: el plan de bootstrap situaba
"contratos" en `ports`. Este documento lo precisa sin contradecirlo — `ports`
sigue siendo el hogar de los contratos **de comportamiento**; `types` sólo aporta
el vocabulario estructural que esos contratos usan.

---

## 8. Decisiones arquitectónicas abiertas (NO resueltas aquí)

| # | Decisión pendiente | Por qué importa | Estado |
| --- | --- | --- | --- |
| D-01 | ¿Se crea `@pelayo2010/contracts` como paquete real? | Determina dónde viven los DTOs y payloads de evento versionados. | Abierta. Recomendación: diferir hasta que exista la primera frontera real. |
| D-02 | ¿Se adopta validación runtime (Zod u otra) en el Core? | Introduciría la primera dependencia externa; afecta al tamaño y al grafo. | Abierta. |
| D-03 | ¿Dónde viven los modelos de dominio compartidos por varios dominios? | Riesgo de ciclo entre `identity`, `session` y `relationship-authorization`. | Abierta. |
| D-04 | ¿Los errores del Core son un paquete propio o viven en `types`? | Los errores tienen runtime (clases), lo que rompería la pureza de `types`. | Abierta. |
| D-05 | ¿`vision` es capacidad del Core o vertical de producto? | Afecta a si pertenece a ConfÍA Core o se queda en la vertical. | Abierta. |
| D-06 | Acceso al origen real (Nokai) para inventariar tipos de dominio. | Sin él, ninguna migración de dominio puede empezar. | Bloqueante externo. |
| D-07 | ¿Versionado independiente por paquete o lockstep de todo el Core? | El bootstrap dice independiente con release por lotes; no está validado. | Abierta. |

Ninguna de estas decisiones se implementa ni se cierra en este documento.
