# ADR-005 — Alcance definitivo de `@pelayo2010/types`

- **Identificador:** ADR-005
- **Estado:** **Aceptado** (alternativa A ratificada con carta de alcance cerrada: vocabulario estructural + `CoreError` de ADR-004, nada más)
- **Fecha de aceptación:** 2026-07-27
- **Responsable:** Propietario de la arquitectura de ConfÍA Core
- **Informe asociado:** [`ADR_DECISION_REPORT_ADR-005.md`](../ADR_DECISION_REPORT_ADR-005.md)
- **Origen:** `CORE_PACKAGE_ARCHITECTURE.md` §7 (recomendación con condición de revisión)
- **Fecha de apertura:** 2026-07-27

## Contexto

`@pelayo2010/types` existe, compila y está vacío: ningún tipo del repositorio actual
cumple los tres criterios de admisión (sin dependencias, sin semántica de negocio,
compartido por ≥2 paquetes). `CORE_PACKAGE_ARCHITECTURE.md` §7 recomienda
mantenerlo con alcance reducido, con revisión obligatoria si sigue prácticamente
vacío tras tres migraciones reales.

## Problema

La recomendación de §7 es una recomendación, no una decisión ratificada. Queda
pendiente confirmar formalmente si `types` se mantiene, se fusiona con
`contracts`, se integra en `ports` o se elimina.

## Alternativas posibles

### A. Mantener con alcance estructural estricto (recomendada en §7)
- **Ventajas:** hoja de dependencia cero; grafo acíclico garantizado; coste marginal.
- **Desventajas:** paquete potencialmente vacío durante mucho tiempo.

### B. Fusionar con `contracts`
- **Ventajas:** un paquete menos; todo el "vocabulario de datos" junto.
- **Desventajas:** ata el Core a la cadencia de versiones de los contratos y a su
  posible dependencia de validación runtime; `contracts` aún no existe.

### C. Integrar en `ports`
- **Ventajas:** una sola frontera declarativa.
- **Desventajas:** quien sólo necesite `UUID` arrastra toda la superficie de
  puertos; ruta directa a ciclos.

### D. Eliminar
- **Ventajas:** menos paquetes vacíos que gobernar.
- **Desventajas:** duplicación de utilidades en cada paquete, o alojarlas en
  `kernel`, que perdería su rol de composición.

## Riesgos

- Ratificar A y normalizar paquetes vacíos como estado indefinido.
- Ratificar B/C/D y tener que reintroducir la hoja neutra más adelante con
  breaking changes en todos los imports.

## Impacto sobre el Core

Define el nivel 1 del orden de build y la raíz del grafo de dependencias.

## Paquetes afectados

`types`, `ports`, `contracts` (si se crea), `kernel`, y por transitividad todos.

## Dependencias implicadas

- Depende de **ADR-001** (la opción B exige que `contracts` exista).
- Interactúa con **ADR-003** (¿modelos compartidos en `types`?) y **ADR-004**
  (¿errores en `types`?): ambas presionan por ampliar su alcance.

## Preguntas pendientes

1. ¿Se acepta un paquete publicado vacío en `0.0.0` de forma indefinida?
2. ¿Cuál es el umbral concreto de símbolos que justifica su existencia?
3. ¿La revisión tras tres migraciones se automatiza o es manual?

## Criterios necesarios para decidir

- Resultado del inventario real de tipos en origen — bloqueado por ADR-006.
- Resolución de ADR-001, ADR-003 y ADR-004, que delimitan por exclusión su alcance.

---

## Resolución (2026-07-27)

### Alternativa seleccionada: **A, ratificada con carta de alcance cerrada**

Se ratifica la alternativa **A** (mantener `@pelayo2010/types` con alcance estructural
estricto) y se cierran los tres puntos que §7 dejaba abiertos. La ratificación no
es una reiteración de la recomendación: fija por primera vez un **alcance
taxativo, un umbral y un régimen de revisión**.

#### 1. Alcance admitido (lista cerrada)

`@pelayo2010/types` contiene **exclusivamente**:

1. **Vocabulario estructural sin semántica de negocio**: alias de identificador
   (`UUID`, `Timestamp`, `ISODateString`), utilidades de tipo puras
   (`DeepReadonly`, `Branded<T, K>`) y afines.
2. **El núcleo de error serializable `CoreError`** y el tipo `Result<T, E>`,
   por mandato expreso de **ADR-004** (alternativa E).

No contiene nada más.

#### 2. Alcance prohibido (lista cerrada)

- Modelos de dominio, entidades, agregados y value objects — prohibidos por
  **ADR-003**: tienen dueño semántico en su paquete de dominio.
- DTOs, eventos y contratos de red o de proceso — reservados a
  `@pelayo2010/contracts` por **ADR-001**; su ausencia hoy **no** los reubica aquí.
- Interfaces de comportamiento (puertos) — pertenecen a `@pelayo2010/ports`.
- Cualquier valor de runtime que no sea una constante de tipo: sin clases, sin
  funciones de fábrica, sin validadores. La validación vive en la frontera por
  **ADR-002**.
- Cualquier dependencia externa, de runtime o de tipos. Cero dependencias,
  `peerDependencies` limitadas a `typescript`.

#### 3. Criterio de admisión (los tres deben cumplirse)

Un símbolo entra en `types` sólo si: (a) no tiene semántica de negocio,
(b) es consumido por **≥ 2** paquetes del Core, y (c) no arrastra ninguna
dependencia. Un símbolo que falle cualquiera de los tres se queda en su paquete
dueño.

#### 4. Respuesta a las preguntas pendientes

1. **¿Se acepta un paquete publicado vacío de forma indefinida?** No se publica
   vacío. `types` permanece en el repositorio como paquete interno y **no se
   publica** hasta contener al menos el `CoreError` de ADR-004. Un paquete vacío
   es un estado legítimo *in-tree*, no un artefacto publicable.
2. **¿Umbral concreto de símbolos?** No hay umbral numérico de existencia: el
   mandato de ADR-004 basta por sí solo para justificar el paquete. El umbral
   relevante es el de **admisión por símbolo** (punto 3), no el de tamaño.
3. **¿La revisión tras tres migraciones se automatiza o es manual?** Se sustituye
   por una condición objetiva y verificable por build: si tras la migración de
   `ports` y del nivel de identidad `types` no contiene el núcleo de error, se
   abre una ADR sustitutiva. No se automatiza; se verifica por inspección del
   paquete.

#### 5. Alternativas descartadas

- **B (fusionar con `contracts`)** — **inviable hoy**: `contracts` no existe y su
  creación está diferida por ADR-001. Elegirla obligaría a adelantar el
  disparador, lo que reabriría un ADR aceptado.
- **C (integrar en `ports`)** — descartada: invierte el grafo (el nivel 1 pasaría
  a depender del nivel 2) y contradice la separación estructura/comportamiento
  que ADR-003 y ADR-001 sostienen.
- **D (eliminar)** — **imposible**: ADR-004 sitúa expresamente el `CoreError`
  serializable en `types`. Eliminar el paquete exigiría revocar ADR-004.

### Evidencia que sustenta la elección

- **ADR-004 (aceptada)** sitúa el núcleo de error serializable en `@pelayo2010/types`:
  el paquete tiene contenido obligatorio garantizado. Esto elimina de raíz el
  único inconveniente de A («paquete potencialmente vacío») y hace inaplicable D.
- **ADR-003 (aceptada, alternativa E)** rechaza explícitamente elevar semántica de
  negocio a `types` y asigna dueño semántico a cada modelo. Delimita el alcance
  prohibido por exclusión.
- **ADR-001 (aceptada, alternativa E)** reserva el nombre y la posición de
  `@pelayo2010/contracts` sin crearlo: B es materialmente imposible sin adelantar el
  disparador.
- **ADR-002 (aceptada, alternativa E)** exige cero dependencias de runtime en los
  niveles 1-2 y sitúa la validación en `adapters`: confirma la prohibición de
  valores de runtime dentro de `types`.
- **`SOURCE_READ_N1_NOKAI_PROJECT.md` §2 (fila `types`)**: el origen canónico **no
  tiene módulo `types`**; sitúa los tipos junto a su dominio o en `contracts/`.
  Leído correctamente, esto no favorece D: el origen es un **monopaquete** con 5
  subpaths, donde la hoja neutra es innecesaria porque no hay fronteras de
  paquete que cruzar. El destino es un monorepo de 18 paquetes (§3.3,
  incompatibilidad de granularidad) y sí las tiene.
- **`SOURCE_READ_N1_NOKAI_PROJECT.md` §1.1**: `src/core/package.json` L29-31
  declara `peerDependencies` sólo con `typescript` y cero dependencias de
  runtime. La disciplina de dependencia cero exigida a `types` está validada en
  producción en el origen.
- **`SOURCE_INVENTORY_IDENTITY.md`**: el repositorio destino no contiene ningún
  tipo admisible hoy; la decisión no invalida trabajo existente.

### Alcance excluido

- El contenido literal de `CoreError` y sus variantes queda fuera: ADR-004
  recortó expresamente la lista de variantes.
- La cadencia de versiones y la publicación de `types` corresponden a **ADR-007**.
- La re-partición de los 12 módulos del origen en los 18 paquetes del destino es
  un plan de migración, no esta decisión.

### Estado

- **Estado:** **Aceptado** (alternativa A ratificada con carta de alcance cerrada)
- **Fecha de aceptación:** 2026-07-27
- **Responsable:** Propietario de la arquitectura de ConfÍA Core
- **Informe asociado:** [`ADR_DECISION_REPORT_ADR-005.md`](../ADR_DECISION_REPORT_ADR-005.md)
