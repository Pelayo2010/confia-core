# ARCHITECTURE_BASELINE_V1.md — Baseline documental de ConfÍA Core

> **Rango normativo:** Consolidación vigente (rango 2, sólo por debajo de las ADR aceptadas) · **Estado:** Vigente · **Registro:** `DOCUMENT_REGISTRY.md`

Documento de **consolidación documental**. No modifica ningún otro documento, no
resuelve ni cierra ninguna ADR, no mueve paquetes ni código. Su función es
unificar por referencia el corpus existente y servir de baseline oficial para las
fases siguientes.

- **Estado:** Baseline candidato (no es Architecture Freeze v1)
- **Versión:** 1.0 · **Fecha:** 2026-07-27
- **Corpus consolidado:** `core/CORE_BOOTSTRAP_PLAN.md`,
  `core/docs/CORE_PACKAGE_ARCHITECTURE.md`, `core/docs/CORE_ARCHITECTURE_AUDIT.md`,
  `core/docs/ADR_INDEX.md`, `core/docs/adr/ADR-001…ADR-007`,
  `core/docs/MIGRATION_TYPES_REPORT.md`

---

## 1. Secuencia oficial de migración de paquetes

Ante la contradicción C-01 (bootstrap §8 empieza por `ports`; arquitectura §5
empieza por `types`), la secuencia oficial es la de
`CORE_PACKAGE_ARCHITECTURE.md` §5, por ser la única compatible con el grafo
acíclico y con la regla de migración por hojas. La secuencia del bootstrap §8
queda como **histórica e informativa**.

```text
Nivel 1  types
Nivel 2  contracts            (sólo si ADR-001 lo acepta; si no, nivel omitido)
Nivel 3  ports
Nivel 4  config → kernel → runtime
Nivel 5  event-bus → metrics → observability
Nivel 6  identity → authentication → authorization → relationship-authorization → session
Nivel 7  storage → notifications → realtime → vision
Nivel 8  adapters
```

Reglas de la secuencia:

1. Un nivel no se inicia hasta que todos los anteriores estén cerrados según la
   regla "mismo código, mismos tests, mismo comportamiento".
2. El nivel 2 es condicional: hasta que ADR-001 se acepte, no se migra nada a
   `contracts` ni se crea el paquete.
3. Dentro del nivel 5, la divergencia de orden `metrics`/`observability` (M-03)
   se resuelve a favor de esta lista: `metrics` antes que `observability`.
4. `adapters` es siempre el último; ningún paquete del Core puede importarlo.
5. La secuencia de verticales posterior al Core (Nokai → Bipolar Tracking →
   PetMindAI → Aurum → BoltQI) se mantiene tal como la fija el bootstrap §8.

---

## 2. Inventario oficial de paquetes del Core

18 paquetes. El bootstrap enumera 17 porque es anterior a la creación de
`@pelayo2010/types` (hallazgo C-02); este inventario prevalece.

| # | Paquete | Capa | Nivel de migración | Estado actual |
| --- | --- | --- | --- | --- |
| 1 | `types` | base estructural | 1 | creado, vacío |
| 2 | `ports` | frontera declarativa | 3 | creado, vacío |
| 3 | `kernel` | núcleo | 4 | creado, vacío |
| 4 | `config` | núcleo | 4 | creado, vacío |
| 5 | `runtime` | núcleo | 4 | creado, vacío |
| 6 | `event-bus` | infra transversal | 5 | creado, vacío |
| 7 | `metrics` | infra transversal | 5 | creado, vacío |
| 8 | `observability` | infra transversal | 5 | creado, vacío |
| 9 | `identity` | identidad y acceso | 6 | creado, vacío |
| 10 | `authentication` | identidad y acceso | 6 | creado, vacío |
| 11 | `authorization` | identidad y acceso | 6 | creado, vacío |
| 12 | `relationship-authorization` | identidad y acceso | 6 | creado, vacío |
| 13 | `session` | identidad y acceso | 6 | creado, vacío |
| 14 | `storage` | capacidades | 7 | creado, vacío |
| 15 | `notifications` | capacidades | 7 | creado, vacío |
| 16 | `realtime` | capacidades | 7 | creado, vacío |
| 17 | `vision` | capacidades | 7 | creado, vacío |
| 18 | `adapters` | frontera tecnológica | 8 | creado, vacío |

Paquete **no existente y no autorizado a crearse** en este baseline:
`contracts` (pendiente de ADR-001). Cualquier otro paquete nuevo exige ADR previa.

Notas del inventario:
- `metrics` vs `observability` y `kernel` vs `runtime`: frontera **documentada el
  2026-07-27** en `B04_BOUNDARY_RESOLUTION.md` (B-04 cerrado). El inventario los
  mantiene separados; aquella resolución fija el propietario único de cada elemento
  sin alterar el inventario ni la secuencia.
- `vision` permanece en el inventario aunque su condición de capacidad del Core o
  de vertical de producto sigue abierta (D-05, sin ADR asignada).

---

## 3. Jerarquía normativa entre documentos

Orden de prevalencia en caso de conflicto (de mayor a menor):

```text
1. ADR en estado "Aceptado"                       ← máxima autoridad
2. ARCHITECTURE_BASELINE_V1.md (este documento)   ← consolidación vigente
3. CORE_PACKAGE_ARCHITECTURE.md                   ← normativo en grafo y vocabulario
4. ADR en estado "Propuesto"                      ← informativo, no aplicable
5. CORE_ARCHITECTURE_AUDIT.md                     ← diagnóstico, no normativo
6. Informes de migración (MIGRATION_*_REPORT.md)  ← evidencia histórica
7. CORE_BOOTSTRAP_PLAN.md                         ← histórico de sprint
```

Precisiones:

- `CORE_BOOTSTRAP_PLAN.md` conserva valor histórico y descriptivo. Sus secciones
  §2 (dirección de dependencias), §4-§5 (versionado y publicación) y §8 (orden de
  migración) **no son aplicables** como norma: quedan sustituidas por §1 de este
  documento, por §3 de la arquitectura y por lo que decida ADR-007.
- Dentro de `CORE_PACKAGE_ARCHITECTURE.md`, ante discrepancia entre el diagrama
  ASCII y la matriz de §3 (M-01), **prevalece la matriz**. El diagrama es apoyo
  visual.
- La auditoría no crea norma: identifica desviaciones respecto de la norma.
- Ningún documento adquiere normatividad por estar implementado en
  configuración. La existencia de `.changeset` no ratifica el versionado del
  bootstrap (M-04).

---

## 4. Interpretación de los ADR en estado "Propuesto"

Regla general: **un ADR `Propuesto` no autoriza, no prohíbe y no obliga.**
Describe un problema y sus alternativas; no es fuente de norma.

Reglas operativas:

1. No puede citarse un ADR `Propuesto` como justificación de una migración, de un
   import o de la creación de un paquete.
2. El área que cubre un ADR `Propuesto` está **congelada**: no se migra código ni
   se toman decisiones de facto en ese ámbito.
3. Si una regla vigente concede algo que un ADR `Propuesto` debate, la regla queda
   **condicionada y suspendida** en el punto en disputa. Caso vigente: la celda
   "dominio → dominio ✓ (acíclico)" de la matriz §3 queda suspendida hasta que
   ADR-003 se acepte (M-02). **Levantada el 2026-07-27**: ADR-003 aceptada con la
   alternativa E; `dominio → dominio` queda permitido únicamente en sentido
   descendente `identity → authentication → authorization →
   relationship-authorization → session`.
4. Implementar por adelantado la alternativa preferida de un ADR abierto se
   considera decisión de facto y está prohibido.
5. Un ADR pasa a `Aceptado` sólo mediante el procedimiento de gobernanza, con
   fecha y responsable. Mientras no exista rol de aceptación definido (A-02),
   **ningún ADR puede cambiar de estado**.
6. Estados admitidos y su efecto: `Propuesto` (congela el área) → `Aceptado`
   (norma máxima) | `Rechazado` (cierra el área sin cambio) | `Sustituido`
   (remite a la ADR que lo reemplaza).

Estado actual (actualizado 2026-07-27): **ADR-006 está `Aceptado`** (alternativa A,
acceso directo de sólo lectura a Nokai; ver `ADR_DECISION_REPORT_ADR-006.md`). Los
seis ADR restantes siguen en `Propuesto`, por lo que las áreas de contratos,
validación runtime, modelos de dominio compartidos, taxonomía de errores, alcance
de `types` y versionado permanecen congeladas.

Precisión sobre la regla 5: la gobernanza mínima quedó constituida en el anexo A del
informe de decisión de ADR-006 (rol de Propietario de la arquitectura, procedimiento
de aceptación y registro de decisiones en `ADR_INDEX.md` §6). A partir de esa
constitución los cambios de estado de ADR son válidos.

Efecto de ADR-006 aceptada: se levanta el bloqueo de **debate** de ADR-001, 002,
003, 005 y 007; su **cierre** sigue condicionado a que exista inventario real de
origen. La aceptación no autoriza por sí sola ninguna migración de código.

---

## 5. Inconsistencias que permanecen abiertas

Este baseline resuelve por prevalencia documental C-01, C-02, A-01, A-03, M-01 y
M-03. Permanecen abiertas y dependen de decisión futura:

| Ref. | Inconsistencia | Depende de |
| --- | --- | --- |
| A-02 | No existe rol, propietario ni quórum para aceptar un ADR; la gobernanza es inejecutable | Decisión organizativa (sin ADR asignada) |
| A-04 | Falsa correspondencia D-05 ↔ ADR-005; D-05 (`vision`) queda huérfana | Decisión de alcance de producto |
| A-05 | La premisa "el Core está extraído, desacoplado y validado" no es verificable desde aquí | Habilitada por ADR-006 (Aceptada); se verifica con el inventario de origen |
| A-02 | Rol y procedimiento de aceptación de ADR | **Cerrada** por el anexo A de `ADR_DECISION_REPORT_ADR-006.md` (gobernanza mínima) |
| M-02 | La matriz autoriza `dominio → dominio` que ADR-003 aún debate | **Cerrada** el 2026-07-27 por ADR-003 (aristas descendentes desde `identity`, verificables con `tsc -b`) |
| M-04 | Versionado y publicación fijados en el bootstrap e implementados en `.changeset`, pero reabiertos | **Cerrada** el 2026-07-27 por ADR-007: lockstep sustituye al «independiente por paquete» del bootstrap §4; `.changeset` se conserva sin ejecutar hasta el disparador |
| M-05 | Regla de importación 7 (app anfitriona ↔ Core) no es verificable ni automatizable | Reescritura normativa pendiente |
| M-06 | No hay criterio objetivo de cuándo una decisión exige ADR | Gobernanza (A-02) |
| B-01 | Sin versionado ni política de revisión de los documentos | Gobernanza (A-02) |
| B-03 | Sin plantilla formal de ADR | Gobernanza (A-02) |
| B-04 | Frontera no documentada entre `metrics`/`observability` y `kernel`/`runtime` | **Cerrada** el 2026-07-27 por `B04_BOUNDARY_RESOLUTION.md` |
| B-05 | Prioridad de ADR-005 posiblemente infravalorada dado que `types` es nivel 1 | **Cerrada** el 2026-07-27: ADR-005 aceptada; el nivel 1 queda definido |
| D-05 | `vision`: capacidad del Core o vertical de producto | Sin dueño asignado |

Ninguna de estas entradas se resuelve aquí.

---

## 6. Bloqueos dependientes de Nokai y bloqueos independientes

### 6.1 Dependen de Nokai (ADR-006)

- Inventario real de tipos, modelos y contratos de origen.
- **ADR-007 queda cerrada** el 2026-07-27 con la evidencia de origen ya obtenida;
  no requiere lecturas nuevas. **ADR-005 queda cerrada** el 2026-07-27: su
  alcance se delimita por exclusión desde ADR-001, ADR-003 y ADR-004, ya
  aceptadas, sin necesidad de inventario adicional de origen. **ADR-003 deja de estar bloqueada y queda cerrada** el
  2026-07-27 con la lectura autorizada de N-1 (`SOURCE_READ_N1_NOKAI_PROJECT.md`),
  que aporta el inventario nominal, la matriz de consumo y el grafo de referencias
  exigidos por `ADR_003_SOURCE_INVENTORY_CHECK.md`. **ADR-001 y ADR-002 dejan de depender de Nokai** al
  cerrarse con diferimiento y reserva normativa; lo que sigue dependiendo del
  origen es la evaluación de sus disparadores, no la decisión.
  Matiz posterior (2026-07-27): **ADR-001 queda cerrada** sin necesidad de
  inventario, al decidirse el **diferimiento con reserva normativa** del paquete
  `@pelayo2010/contracts`. Lo que sigue dependiendo de Nokai es la evaluación del
  disparador de creación, no la decisión.
- Verificación de la premisa de desacoplamiento (A-05).
- Toda migración de código, en cualquier nivel, incluido el nivel 1.
- Cierre de `MIGRATION_TYPES_REPORT.md` con resultado distinto de "sin migración".

### 6.2 No dependen de Nokai

- Definición de roles, propietario de la arquitectura y procedimiento de
  aceptación de ADR (A-02).
- Criterio objetivo de creación de ADR (M-06) y plantilla (B-03).
- Jerarquía normativa y cabeceras de estado por documento (A-03, B-01) — cubierto
  por este baseline en lo esencial.
- Corrección de la trazabilidad D-xx ↔ ADR-xxx y asignación de dueño a D-05 (A-04).
- Reescritura verificable de la regla de importación 7 (M-05).
- Frontera de responsabilidad entre paquetes de telemetría y de núcleo (B-04).
- Actualización de `core/docs/README.md` como índice (B-02).
- ADR-004 (taxonomía de errores) — **cerrada el 2026-07-27** (alternativa E,
  alcance recortado): error serializable sin runtime en `@pelayo2010/types`,
  `Result<T, CoreError>` en los puertos y traducción a excepciones sólo en
  `adapters` / `observability`. Los códigos de frontera (ADR-001), el error de
  validación (ADR-002) y la lista literal de variantes (inventario de origen)
  quedan fuera del alcance aceptado.
- ADR-002 (validación runtime) — **cerrada el 2026-07-27** (alternativa E):
  el Core mantiene cero dependencias externas de runtime; la validación de datos
  externos es **obligatoria en la frontera** (`adapters`, y `contracts` cuando
  exista); el fallo se representa con el `CoreError` de ADR-004; la elección de
  librería se difiere al mismo disparador de frontera real que ADR-001.
- ADR-003 (modelos de dominio compartidos) — **cerrada el 2026-07-27**
  (alternativa E): un único paquete dueño por modelo; `identity` es la raíz del
  nivel de identidad y las aristas sólo van en sentido descendente; los modelos
  sin dueño semántico quedan reservados a `@pelayo2010/contracts` (ADR-001); no se
  crea `@pelayo2010/domain` y el inventario de 18 paquetes queda cerrado; `types` no
  recibe semántica de negocio.
- ADR-005 (alcance de `@pelayo2010/types`) — **cerrada el 2026-07-27** (alternativa A
  ratificada con carta de alcance cerrada): `types` contiene **sólo** vocabulario
  estructural sin semántica de negocio y el núcleo `CoreError` / `Result<T, E>`
  de ADR-004. Prohibidos modelos de dominio (ADR-003), DTOs y contratos
  (reservados a `contracts` por ADR-001), puertos, valores de runtime y toda
  dependencia externa. Admisión por símbolo: sin semántica de negocio + ≥2
  consumidores + cero dependencias. No se publica vacío.
- ADR-007 (estrategia de versionado) — **cerrada el 2026-07-27** (alternativa E):
  **Fase 0** sin publicación, todos los paquetes en `0.0.0` y `private`, consumo
  sólo por workspace; **Fase 1** en lockstep (versión única para todo el Core,
  primera publicación en `0.1.0`) al activarse el disparador de un consumidor
  externo nominado por escrito. El nombre `@pelayo2010/core` **no se publica desde
  este repositorio**: la colisión con el artefacto del origen se resuelve por
  abstención, sin tocar Nokai. Registro concreto diferido al disparador.

Conclusión operativa: el programa está bloqueado para **migrar**, pero no para
**gobernar**. Todo el bloque 6.2 puede completarse sin acceso a Nokai.

---

## 7. Criterios objetivos para declarar "Architecture Freeze v1"

El freeze se declara sólo si **todos** los criterios se cumplen y son verificables
por lectura del repositorio:

| # | Criterio | Verificación |
| --- | --- | --- |
| F-01 | Existe una única secuencia de migración vigente y ningún documento normativo la contradice | §1 de este baseline y ausencia de norma en conflicto |
| F-02 | El inventario de paquetes del repositorio coincide exactamente con el inventario oficial | `ls core/packages` == §2 |
| F-03 | Jerarquía normativa declarada y cabecera de estado (normativo/histórico/informativo) presente en cada documento del corpus | inspección documental |
| F-04 | Rol de arquitecto responsable y procedimiento de aceptación de ADR definidos y publicados | documento de gobernanza existente |
| F-05 | Criterio objetivo de creación de ADR enumerado (disparadores) y plantilla disponible | `ADR_INDEX.md` + `adr/TEMPLATE.md` |
| F-06 | Trazabilidad D-xx ↔ ADR-xxx íntegra, sin falsas correspondencias, y D-05 con dueño asignado | tabla de trazabilidad verificable |
| F-07 | ADR-006 con dueño, fecha límite y modalidad de acceso decidida (aceptada o rechazada) | estado de ADR-006 ≠ `Propuesto` |
| F-08 | ADR-001, ADR-003 y ADR-005 en estado distinto de `Propuesto` (definen nivel 1-3 del grafo) | estados de ADR |
| F-09 | Ninguna regla vigente concede lo que un ADR abierto debate (M-02 cerrada o marcada como condicionada en el documento fuente) | inspección de la matriz §3 |
| F-10 | Grafo de dependencias sin ciclos y `tsconfig` project references coincidente con la secuencia oficial | `tsc -b` + revisión de referencias |
| F-11 | Reglas de importación redactadas de forma verificable, incluida la frontera app anfitriona ↔ Core | inspección + regla de lint prevista |
| F-12 | Versionado y publicación ratificados por ADR-007, coherentes con la configuración de `.changeset` existente | estado de ADR-007 |

Criterios de estado actual:

- Cumplidos: **F-01, F-02, F-03 (parcial)**, **F-04** (gobernanza mínima, anexo A del
  informe de ADR-006) y **F-07** (ADR-006 con dueño, fecha y modalidad decidida).
- Sin cambio por ADR-004: ningún criterio F-xx la nombra. Su aceptación reduce el
  riesgo de F-08 (ADR-005 pierde una de sus tres precondiciones) pero no cumple
  ningún criterio por sí sola.
- **F-08 queda CUMPLIDO** (2026-07-27): ADR-001, ADR-003 y **ADR-005** están todas
  en estado distinto de `Propuesto`. Los niveles 1-3 del grafo quedan definidos.
- **F-12 queda CUMPLIDO** (2026-07-27): ADR-007 ratifica y corrige el bootstrap §4
  (lockstep en lugar de versionado independiente) y deja `.changeset` coherente al
  no ejecutar releases durante la Fase 0.
- **F-09 pasa a cumplido** (2026-07-27): la única regla que concedía lo que un ADR
  abierto debatía era M-02, cerrada por ADR-003.
- ADR-003 cierra además el inventario de paquetes: F-02 deja de estar expuesto a
  la aparición de un `@pelayo2010/domain`.

- Sin cambio por ADR-002: ningún criterio F-xx la nombra. Refuerza F-11 (regla
  de importación y frontera de datos verificable) sin cumplirlo por sí sola.

**Estado tras el cierre de las siete ADR (2026-07-27):** cumplidos F-01, F-02,
F-03 (parcial), F-04, F-07, F-08, F-09 y F-12. Restan **F-03 (completo), F-05,
F-06, F-10 y F-11**, ninguno de los cuales depende ya de una decisión
arquitectónica: son trabajo documental y de verificación mecánica.

**El Architecture Freeze v1 no queda declarado por ADR-007**, pero deja de estar
bloqueado por decisiones: ninguna ADR permanece abierta.
- Pendientes de decisión: **ninguno**.
- Alcanzables ya, sin ADR de por medio: **F-03 (completo), F-05, F-06, F-10, F-11**.

**Declaración (actualizada 2026-07-27):** ConfÍA Core **aún no declara Architecture
Freeze v1**, pero la fase de decisión arquitectónica está **completa**: las siete
ADR del registro están aceptadas. Lo que resta —F-03 completo, F-05, F-06, F-10 y
F-11— es documental y verificable mecánicamente, sin ninguna decisión pendiente.

---

### Cierre de las fases no arquitectónicas (2026-07-27)

Las cinco fases restantes quedan **cerradas** con evidencia verificable. Auditoría
completa en `FREEZE_V1_PHASE_AUDIT.md`; declaración en `CORE_CLOSURE.md`.

| Criterio | Estado | Evidencia |
| --- | --- | --- |
| F-03 | **Cumplido** | `DOCUMENT_REGISTRY.md` + cabecera de rango/estado en los 21 documentos del corpus (excepción justificada: los 7 ficheros `adr/ADR-XXX-*.md`, que ya declaran `Estado` y no se editan por la regla de gobernanza 3) |
| F-05 | **Cumplido** | `ADR_INDEX.md` §5.1 (disparadores T-1…T-8) + `adr/TEMPLATE.md` |
| F-06 | **Cumplido** | `DECISION_TRACEABILITY.md`: A-04 corregida, ADR-005 con origen real (§7 de arquitectura), D-05 asignada al Propietario de producto sin resolverse |
| F-10 | **Cumplido** | `DEPENDENCY_GRAPH_VERIFICATION.md`: `npx tsc -b` exit 0, 18 proyectos, cero aristas declaradas ⇒ grafo acíclico y sin conflicto con §1 |
| F-11 | **Cumplido** | `IMPORT_RULES.md`: R-1…R-10 verificables (incluida la frontera app anfitriona ↔ Core, R-7a/R-7b) y lint previsto P-1…P-7 |

**Los 12 criterios F-01…F-12 están cumplidos. ConfÍA Core declara el Architecture
Freeze v1 el 2026-07-27** (`CORE_CLOSURE.md`).

Hallazgos cerrados de §5 por esta ejecución: **A-04** (trazabilidad, F-06), **M-05**
(regla de importación verificable, F-11), **B-01/B-03** (versionado documental y
plantilla de ADR, F-03/F-05) y **B-02** (`README.md` como índice). **B-04** se cerró
posteriormente, el 2026-07-27, en `B04_BOUNDARY_RESOLUTION.md`. Permanece abierto,
**sin bloquear el Freeze**: D-05 (`vision`, ya con dueño).

---

## 8. Lo que este documento no hace

- No resuelve ni cierra ningún ADR.
- No modifica, reescribe ni deroga el contenido de ningún documento existente:
  sólo declara su rango normativo.
- No crea, elimina, renombra ni mueve paquetes.
- No autoriza ninguna migración de código.
- No toca Nokai ni PetMindAI.
