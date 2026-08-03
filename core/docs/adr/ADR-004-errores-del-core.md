# ADR-004 — ¿Los errores del Core son un paquete propio o viven en `types`?

- **Identificador:** ADR-004
- **Estado:** **Aceptado** (alternativa E, alcance recortado)
- **Fecha de aceptación:** 2026-07-27
- **Responsable:** Propietario de la arquitectura de ConfÍA Core
- **Informe asociado:** [`ADR_DECISION_REPORT_ADR-004.md`](../ADR_DECISION_REPORT_ADR-004.md)
- **Origen:** `CORE_PACKAGE_ARCHITECTURE.md` §8, decisión D-04
- **Fecha de apertura:** 2026-07-27

## Contexto

`types` está definido como hoja estructural sin lógica ejecutable relevante. Los
errores, sin embargo, suelen implementarse como clases que extienden `Error`, lo
que implica runtime real. `ports` ya contempla tipos de error de puerto como
uniones discriminadas.

## Problema

No hay un hogar definido para la taxonomía de errores del Core, ni criterio sobre
si los errores se modelan como clases, como uniones discriminadas o como
`Result<T, E>`.

## Alternativas posibles

### A. Errores como uniones discriminadas en `types`
- **Ventajas:** sin runtime; mantiene `types` puro; encaja con `Result`.
- **Desventajas:** sin stack trace; peor integración con `try/catch` e instrumentación.

### B. Paquete `@pelayo2010/errors` con clases
- **Ventajas:** stack traces, jerarquía, `instanceof`; punto único de catálogo.
- **Desventajas:** paquete nuevo; runtime compartido por todo el Core; cualquier
  cambio afecta a todos.

### C. Errores en `kernel`
- **Ventajas:** sin paquete nuevo; `kernel` ya es infraestructura común.
- **Desventajas:** convierte `kernel` en dependencia universal, invirtiendo su rol
  de composición y arriesgando ciclos.

### D. Cada paquete define sus errores; nada compartido
- **Ventajas:** cohesión y autonomía.
- **Desventajas:** sin taxonomía común; imposible mapear errores a códigos de
  frontera de forma consistente.

### E. (Añadida en el análisis de resolución) Núcleo de error serializable en `types` + adaptación en los bordes

La forma canónica del error del Core es un **objeto plano serializable**
(unión discriminada con `code`, `message` y `details` opcional) declarado en
`@pelayo2010/types`, sin `class`, sin `extends Error` y sin runtime. Los puertos
devuelven `Result<T, CoreError>` en lugar de lanzar. La conversión a
excepciones, stack traces y telemetría ocurre exclusivamente en los
**adaptadores** y en `observability`, que sí pueden tener runtime.

- **Ventajas:** conserva `types` como hoja pura sin runtime; errores
  serializables por construcción (cruzan frontera de red y de proceso);
  taxonomía única sin paquete nuevo; no obliga a decidir hoy el catálogo de
  códigos de frontera (queda con los contratos, ADR-001) ni la forma del error
  de validación (ADR-002).
- **Desventajas:** el estilo `Result` es más verboso; la observabilidad con
  stack trace requiere trabajo explícito en los adaptadores; exige disciplina
  para no reintroducir clases en niveles bajos.

## Riesgos

- Elegir A y necesitar observabilidad con stack traces más adelante.
- Elegir B o C y romper la pureza de dependencias del Core.
- Sin decisión, cada migración inventa su propio estilo de error.
- Elegir E y descubrir que el origen (Nokai) usa clases de error de forma
  extendida, encareciendo la adaptación durante la migración.

---

## Decisión

Se **acepta la alternativa E**.

La taxonomía de errores del Core es una **unión discriminada serializable**
declarada en `@pelayo2010/types`, con estilo general `Result<T, CoreError>` en las
firmas de puertos, y traducción a excepciones/stack trace únicamente en
adaptadores y en `observability`.

Se descartan:

- **A** — correcta en pureza, pero incompleta: no fija estilo (`Result` vs
  excepciones) ni serializabilidad; E es A completada.
- **B** (`@pelayo2010/errors`) — introduce runtime compartido por todo el Core y un
  paquete transversal cuyo cambio impacta a los 18 restantes; coste de reversión
  alto y sin necesidad demostrada aún.
- **C** (`kernel`) — convierte el paquete de composición en dependencia
  universal, invirtiendo su rol y arriesgando ciclos.
- **D** (sin taxonomía común) — imposibilita el mapeo consistente de errores a
  códigos de frontera; homogeneizar después sería breaking.

### Alcance de la decisión (recorte explícito)

Esta aceptación fija **forma, hogar y estilo** del error del Core. **No** fija:

1. el catálogo concreto de códigos de error de frontera → **ADR-001**;
2. la forma del error de validación ni el validador que lo produce → **ADR-002**;
3. la lista literal de variantes de `CoreError`, que se derivará del inventario
   de origen habilitado por **ADR-006**.

Por ese recorte la decisión puede cerrarse hoy sin violar la precondición B.4 de
`ADR_RESOLUTION_PLAN.md`: lo que dependía de ADR-001 y ADR-002 queda fuera del
alcance aceptado y permanece abierto en esas ADR.

### Consecuencias vinculantes

- `@pelayo2010/types` sigue siendo paquete **sin runtime**: prohibido declarar allí
  `class ... extends Error`.
- Todo puerto nuevo o migrado declara su fallo como `Result<T, CoreError>`.
- Ningún paquete distinto de `adapters` y `observability` puede lanzar o
  capturar excepciones como mecanismo de contrato.
- Ninguna de estas consecuencias se implementa en esta fase: no se crea código,
  ni tipos, ni paquetes.

### Respuesta a las preguntas pendientes

1. Estilo general: **`Result<T, E>`** dentro del Core; excepciones sólo en bordes.
2. Trazabilidad con stack trace: **sí**, resuelta en el borde (adaptadores /
   `observability`), no en el tipo.
3. Serializabilidad: **obligatoria** — es la propiedad que motiva la alternativa E.

## Impacto sobre el Core

Afecta a la firma de todos los puertos, a la estrategia de observabilidad y a la
definición de `types` como paquete sin runtime.

## Paquetes afectados

`types`, `ports`, `kernel`, `observability`, `contracts` (si se crea), `adapters`.

## Dependencias implicadas

- Depende de **ADR-001** (códigos de error de frontera viven con los contratos).
- Depende de **ADR-002** (los errores de validación son un caso concreto).
- Afecta a la recomendación de `types` recogida en `CORE_PACKAGE_ARCHITECTURE.md` §7.

## Preguntas pendientes

1. ¿El Core adopta `Result<T, E>` como estilo general o excepciones?
2. ¿Se requiere trazabilidad con stack trace en el runtime objetivo?
3. ¿Los errores deben ser serializables para cruzar fronteras?

## Criterios necesarios para decidir

- Decisión previa sobre estilo de manejo de errores (excepciones vs `Result`).
- Requisitos de observabilidad definidos.
- Resolución de ADR-001 y ADR-002.
