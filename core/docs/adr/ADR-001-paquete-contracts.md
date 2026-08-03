# ADR-001 — ¿Se crea `@pelayo2010/contracts` como paquete real?

- **Identificador:** ADR-001
- **Estado:** **Aceptado** (alternativa B reforzada, con condiciones vinculantes)
- **Fecha de aceptación:** 2026-07-27
- **Responsable:** Propietario de la arquitectura de ConfÍA Core
- **Informe asociado:** [`ADR_DECISION_REPORT_ADR-001.md`](../ADR_DECISION_REPORT_ADR-001.md)
- **Origen:** `CORE_PACKAGE_ARCHITECTURE.md` §8, decisión D-01
- **Fecha de apertura:** 2026-07-27

## Contexto

`CORE_PACKAGE_ARCHITECTURE.md` define `contracts` como figura conceptual: DTOs,
payloads de evento y formas persistidas, versionados y serializables. El paquete
no existe en el repositorio. `CORE_BOOTSTRAP_PLAN.md` situaba "los contratos" en
`@pelayo2010/ports`, sin distinguir contrato de comportamiento de contrato de datos.

## Problema

No está definido dónde viven los DTOs y payloads versionados que cruzan
fronteras de proceso: en un paquete propio `@pelayo2010/contracts`, dentro de
`@pelayo2010/ports`, o en cada paquete de dominio dueño de la frontera.

## Alternativas posibles

### A. Crear `@pelayo2010/contracts` ahora
- **Ventajas:** frontera de datos explícita desde el principio; versionado
  independiente de los puertos; evita refactor posterior de imports.
- **Desventajas:** un paquete más vacío sin frontera real que lo justifique;
  riesgo de convertirse en vertedero de tipos sin dueño claro.

### B. Diferir su creación hasta la primera frontera real
- **Ventajas:** cero coste hoy; la forma del paquete se decide con casos reales.
- **Desventajas:** durante la espera los DTOs se colocan "provisionalmente" en
  otro sitio y lo provisional tiende a quedarse.

### C. No crearlo nunca; DTOs dentro de `@pelayo2010/ports`
- **Ventajas:** un solo lugar de frontera; menos paquetes que gobernar.
- **Desventajas:** mezcla comportamiento y datos; cualquier consumidor que sólo
  necesite un DTO arrastra toda la superficie de puertos; versionado acoplado.

### D. DTOs distribuidos en cada paquete de dominio
- **Ventajas:** máxima cohesión con el dueño semántico.
- **Desventajas:** duplicación entre dominios; alto riesgo de ciclos; sin punto
  único para auditar la superficie externa.

### E. (Añadida en el análisis de resolución) Diferimiento con reserva normativa

Variante reforzada de B. No se crea el paquete hoy, pero el nombre
`@pelayo2010/contracts`, su posición en el grafo (nivel 2: depende sólo de `types`,
nadie salvo `ports` y capas superiores depende de él) y su disparador de
creación quedan **reservados normativamente**. Simultáneamente se **prohíbe**
aparcar DTOs de frontera de forma provisional en `ports`, `types` o los
dominios: mientras el paquete no exista, no puede migrarse ninguna frontera de
datos.

- **Ventajas:** cero paquetes vacíos nuevos; elimina el único inconveniente real
  de B (lo provisional que se consolida) convirtiéndolo en prohibición explícita;
  no exige inventario para decidirse; no prejuzga ADR-002.
- **Desventajas:** introduce una restricción de secuencia (ninguna frontera de
  datos puede migrarse hasta activar el disparador); exige verificar el
  disparador en cada migración.

## Riesgos

- Elegir A y acabar con un paquete vacío permanente.
- Elegir C o D y necesitar una extracción con breaking changes más adelante.
- Sin decisión, cada migración improvisa y el grafo se degrada.
- Elegir E y que el disparador nunca se evalúe formalmente, dejando el
  diferimiento indefinido de facto.

---

## Decisión

Se **acepta la alternativa E** (diferimiento con reserva normativa).

`@pelayo2010/contracts` **no se crea todavía**. Su nombre, su posición en el grafo y
su disparador de creación quedan reservados; entretanto queda prohibido alojar
DTOs de frontera en cualquier otro paquete.

Se descartan:

- **A** — crear el paquete hoy sería una decisión de facto sin ninguna frontera
  real que la justifique, y produciría el paquete vacío permanente que los
  criterios de aceptación del roadmap declaran riesgo no aceptable.
- **B en su forma original** — correcta en el fondo, pero deja abierto su propio
  inconveniente (los DTOs provisionales). E es B con esa fuga cerrada.
- **C** (DTOs dentro de `ports`) — mezcla contrato de comportamiento con
  contrato de datos, acopla el versionado de ambos y obliga a arrastrar toda la
  superficie de puertos para consumir un solo DTO.
- **D** (DTOs por dominio) — duplicación entre dominios, riesgo directo de
  ciclos y ausencia de punto único para auditar la superficie externa.

### Disparador de creación (condición objetiva)

`@pelayo2010/contracts` se crea en el momento en que se documente **la primera
frontera real** que cumpla, a la vez:

1. el dato cruza proceso, red o límite de persistencia (no es sólo in-memory);
2. tiene al menos un productor y un consumidor identificados;
3. su forma debe permanecer estable frente a cambios internos del Core.

Verificado el disparador, la creación es automática y **no requiere una ADR
nueva**: se ejecuta al amparo de esta decisión, dejando constancia en el informe
de la migración correspondiente.

### Condiciones vinculantes

- Prohibido declarar DTOs, payloads de evento o formas persistidas en `types`,
  `ports` o paquetes de dominio "mientras tanto".
- Ninguna frontera de datos puede migrarse antes de que exista el paquete.
- El nombre `@pelayo2010/contracts` queda reservado; ningún otro paquete puede
  asumir esa responsabilidad.
- Nada de lo anterior se implementa en esta fase: no se crea el paquete, ni
  código, ni tipos.

### Relación con las ADR ya aceptadas

- **ADR-006 (Aceptada):** el inventario de origen es precisamente el mecanismo
  que evaluará el disparador. Esta decisión no lo sustituye, lo espera.
- **ADR-004 (Aceptada):** compatible. Los códigos de error de frontera quedaban
  fuera del alcance de ADR-004 y siguen perteneciendo a `contracts`; al no
  existir aún el paquete, tampoco existen aún esos códigos, y `CoreError`
  permanece en `types` sin conflicto.

### Respuesta a las preguntas pendientes

1. Consumidores externos al monorepo: **no confirmados**. El diferimiento es la
   respuesta correcta mientras no se confirmen.
2. Payloads del `event-bus`: **sin determinar**; es una de las comprobaciones del
   disparador.
3. Compatibilidad versionada desde el día uno: **no se exige**; se decidirá con
   el paquete y en coordinación con ADR-007.

### Relación con ADR-002

El criterio del roadmap pedía cerrar ADR-002 "en el mismo acto" porque el hogar
del validador dependería del paquete. Al no crearse el paquete, no hay hogar que
asignar y la condición queda **sin objeto**: ADR-002 permanece `Propuesta` sin
contradicción. Se reactivará al activarse el disparador.

## Impacto sobre el Core

Afecta al grafo de dependencias, al orden de build (nivel 2) y a la estrategia de
versionado: los contratos externos cambian a otra cadencia que el código interno.

## Paquetes afectados

`ports`, `types`, `event-bus`, `storage`, `realtime`, `notifications`, `vision`,
`adapters`, y cualquier paquete futuro con frontera externa.

## Dependencias implicadas

- Depende de **ADR-002** (si hay validación runtime, su hogar natural es `contracts`).
- Condiciona a **ADR-004** (códigos de error de frontera).
- Relacionada con **ADR-007** (cadencia de versionado independiente).

## Preguntas pendientes

1. ¿Habrá consumidores del Core fuera del propio monorepo (otras verticales, servicios)?
2. ¿Los payloads de evento del `event-bus` cruzan proceso o son sólo in-memory?
3. ¿Se requiere compatibilidad hacia atrás versionada (`v1`, `v2`) desde el día uno?

## Criterios necesarios para decidir

- Inventario de al menos una frontera real con sus DTOs.
- Confirmación de si existen consumidores externos al repositorio.
- Resolución previa o simultánea de ADR-002.
