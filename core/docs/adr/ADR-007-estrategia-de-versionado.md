# ADR-007 — ¿Versionado independiente por paquete o lockstep de todo el Core?

- **Identificador:** ADR-007
- **Estado:** **Aceptado** (alternativa E: lockstep en dos fases, publicación diferida por disparador, nombre `@pelayo2010/core` abandonado)
- **Fecha de aceptación:** 2026-07-27
- **Responsable:** Propietario de la arquitectura de ConfÍA Core
- **Informe asociado:** [`ADR_DECISION_REPORT_ADR-007.md`](../ADR_DECISION_REPORT_ADR-007.md)
- **Origen:** `CORE_PACKAGE_ARCHITECTURE.md` §8, decisión D-07
- **Fecha de apertura:** 2026-07-27

## Contexto

`CORE_BOOTSTRAP_PLAN.md` §4 establece SemVer estricto con versionado independiente
por paquete y release conjunta por lotes, arrancando en `0.0.0`. Esa estrategia se
escribió antes de existir código real y no ha sido validada.

## Problema

No está confirmado si cada paquete versiona por separado o si todo el Core avanza
con una única versión sincronizada, ni cómo se gestionan los cambios de contrato
que propagan major.

## Alternativas posibles

### A. Versionado independiente por paquete
- **Ventajas:** consumidores actualizan sólo lo que necesitan; changelog preciso.
- **Desventajas:** matriz de compatibilidad compleja; el bootstrap ya admite que
  un major en `ports` propaga major a todos los afectados, diluyendo la ventaja.

### B. Lockstep: una versión para todo el Core
- **Ventajas:** compatibilidad trivial; release simple; sin matriz.
- **Desventajas:** majors ruidosos que no afectan a la mayoría; obliga a
  actualizar todo aunque no cambie nada relevante.

### C. Híbrido: lockstep dentro de cada capa, independiente entre capas
- **Ventajas:** equilibrio entre precisión y simplicidad.
- **Desventajas:** reglas más difíciles de explicar y de automatizar.

### D. Sin publicación: consumo sólo por workspace interno
- **Ventajas:** cero coste de versionado hasta que haya consumidores externos.
- **Desventajas:** no sirve si otras verticales consumen el Core como paquete.

## Riesgos

- Adoptar A sin tooling y acabar con versiones desincronizadas a mano.
- Adoptar B y frenar la evolución por miedo a majors globales.
- Publicar antes de tener consumidores y quedar atado a compatibilidad prematura.

## Impacto sobre el Core

Afecta al pipeline de publicación, a la configuración de changesets y a la
definición de "cambio de contrato" del bootstrap §4.

## Paquetes afectados

Todos, más la configuración raíz del workspace y `.changeset`.

## Dependencias implicadas

- Depende de **ADR-001** (los contratos externos suelen exigir cadencia propia).
- Depende de **ADR-003** (el acoplamiento entre dominios determina si el lockstep
  es de facto inevitable).
- Bloqueada informativamente por **ADR-006**.

## Preguntas pendientes

1. ¿Habrá consumidores del Core fuera de este workspace y cuándo?
2. ¿Qué registro privado se usará realmente?
3. ¿Se mantiene el arranque en `0.0.0` con primera publicación en `0.1.0`?

## Criterios necesarios para decidir

- Lista confirmada de consumidores y su cadencia de actualización.
- Resolución de ADR-001 y ADR-003.
- Capacidad de automatización disponible en el pipeline.

---

## Resolución (2026-07-27)

### E. (Añadida en el análisis de resolución) Lockstep del Core en dos fases, con publicación diferida y espacio de nombres saneado

Combinación de **D** como fase presente y **B** como régimen permanente, con
rechazo de **A** y **C**. La decisión tiene tres componentes inseparables.

#### 1. Régimen de versionado por fases

**Fase 0 — Workspace interno (vigente desde hoy).**
- Ningún paquete de ConfÍA Core se publica en ningún registro.
- Todos los paquetes permanecen en `0.0.0`, `"private": true`, consumidos sólo
  por referencias de workspace.
- `.changeset` se conserva configurado pero **no se ejecuta ninguna release**.
- Coste de versionado: cero. No hay matriz de compatibilidad que mantener.

**Disparador de salida de la Fase 0 (objetivo y verificable):** existe un
consumidor **fuera de este workspace** que necesita el Core como paquete
instalable, y ese consumidor está nominado por escrito. Antes de ese hecho, toda
publicación está prohibida.

**Fase 1 — Lockstep (al activarse el disparador).**
- Todos los paquetes del Core comparten **una única versión sincronizada**.
- Se publican juntos, con el mismo número, en la misma release.
- Un cambio incompatible en cualquier paquete produce un major para todo el Core.
- Primera publicación en `0.1.0`; se responde afirmativamente a la pregunta
  pendiente 3.
- El registro concreto (pregunta pendiente 2) se decide en el momento del
  disparador: hoy no hay evidencia que lo determine y elegirlo sería una hipótesis
  sin respaldo.

#### 2. Resolución de la colisión de nombre `@pelayo2010/core`

- El nombre `@pelayo2010/core` **está tomado** por el artefacto del origen
  (`SOURCE_READ_N1_NOKAI_PROJECT.md` §1.1 y §3.1: `src/core/package.json` L2,
  `@pelayo2010/core@1.0.0`, cerrado y certificado).
- **ConfÍA Core (este repositorio) no publicará jamás el nombre `@pelayo2010/core`.**
  La colisión se resuelve por **abstención**, no por disputa: no requiere tocar
  el origen y por tanto respeta la restricción de no alterar el Core de Nokai.
- El espacio de nombres de este repositorio es el conjunto de nombres por paquete
  ya previstos en el inventario oficial: `@pelayo2010/types`, `@pelayo2010/ports`,
  `@pelayo2010/kernel`, `@pelayo2010/identity`, … Ninguno colisiona con el artefacto del
  origen, que es un paquete único.
- Si en el futuro se necesitara un meta-paquete agregador, **no** podrá llamarse
  `@pelayo2010/core`. Requerirá una ADR sustitutiva que fije un nombre distinto.
- El artefacto `@pelayo2010/core@1.0.0` del origen queda calificado como **artefacto
  heredado y congelado** (`CORE_CLOSURE.md` L12-18, modo mantenimiento): es fuente
  de lectura, no línea de versionado de este repositorio. Las series de versiones
  de ambos son **independientes y no comparables**; el `1.0.0` del origen no
  obliga a este repositorio a arrancar por encima de él.

#### 3. Convivencia con la estructura de 18 paquetes

- El origen es un monopaquete con 5 subpaths y versionado lockstep de facto
  (`CORE_CLOSURE.md` L96-104). El destino son 18 paquetes.
- La Fase 1 en lockstep **preserva la semántica de release del origen** mientras
  multiplica la granularidad de compilación e importación. La re-partición es de
  módulos, no de líneas de versión.
- No se hereda ni se continúa la numeración del origen.

### Alternativas descartadas

- **A (independiente por paquete)** — descartada. El propio ADR admite que un
  major en `ports` propaga major a todos los afectados; con la cadena descendente
  fijada por **ADR-003** (`identity → authentication → authorization →
  relationship-authorization → session`) y con `types` como raíz del grafo por
  **ADR-005**, el lockstep es de facto inevitable en la mayoría de cambios
  relevantes. La ventaja de A sería nominal y el coste de la matriz, real.
- **C (híbrido por capas)** — descartada. Requiere reglas difíciles de explicar y
  de automatizar, y no hay hoy ni un solo consumidor que se beneficie de la
  distinción. Complejidad sin demanda demostrada.
- **B pura, publicando ya** — descartada. Publicar sin consumidor externo
  nominado incurre en el riesgo explícito del ADR («quedar atado a compatibilidad
  prematura»).
- **D pura, sin fase 1** — descartada. `CORE_CLOSURE.md` L112-114 nombra
  consumidores previstos (PetMindAI, NOKAI, VoltQA): la publicación llegará, y
  dejarla indefinida sería no decidir.

### Evidencia que sustenta la elección

- `SOURCE_READ_N1_NOKAI_PROJECT.md` §1.1 y §3.1 — el nombre `@pelayo2010/core` ya
  está ocupado por el origen: base fáctica de la resolución por abstención.
- `SOURCE_READ_N1_NOKAI_PROJECT.md` §2 (fila «Versionado») y `CORE_CLOSURE.md`
  L96-104 — el origen opera **SemVer con lockstep de paquete único** y ya aplica
  la regla «cualquier eliminación o rename de un símbolo público obliga a major
  bump». Es el único régimen de versionado validado en producción del que hay
  evidencia.
- `CORE_CLOSURE.md` L112-114 — consumidores previstos nominados (PetMindAI,
  NOKAI, VoltQA). Responde a la pregunta pendiente 1: **sí habrá consumidores
  externos, pero ninguno está activo hoy sobre este repositorio.**
- `CORE_CLOSURE.md` L88 y §2 del informe — el origen usa un **snapshot de API
  pública** como gate de cambios de superficie: precedente directo del criterio de
  «cambio de contrato» que el bootstrap §4 dejaba indefinido.
- `SOURCE_INVENTORY_IDENTITY.md` — el destino no tiene hoy contenido publicable;
  la Fase 0 no priva a nadie de nada.

### Respuesta a las preguntas pendientes

1. **¿Habrá consumidores externos y cuándo?** Sí (evidencia: `CORE_CLOSURE.md`
   L112-114); **no hoy**. La publicación se activa por disparador nominado.
2. **¿Qué registro privado se usará?** Diferido al disparador; no hay evidencia
   que lo determine y decidirlo ahora sería una hipótesis sin respaldo.
3. **¿Se mantiene el arranque en `0.0.0` con primera publicación en `0.1.0`?** Sí,
   se ratifica; el bootstrap §4 se conserva en ese punto y se corrige únicamente
   en el de «versionado independiente por paquete», sustituido por lockstep.

### Alcance excluido

- La elección de registro concreto y las credenciales de publicación.
- La definición literal del snapshot de API pública, que se instrumenta al migrar.
- Cualquier acción sobre el artefacto del origen.

### Estado

- **Estado:** **Aceptado** (alternativa E)
- **Fecha de aceptación:** 2026-07-27
- **Responsable:** Propietario de la arquitectura de ConfÍA Core
- **Informe asociado:** [`ADR_DECISION_REPORT_ADR-007.md`](../ADR_DECISION_REPORT_ADR-007.md)
