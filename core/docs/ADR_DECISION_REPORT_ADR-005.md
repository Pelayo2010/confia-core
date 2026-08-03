# ADR_DECISION_REPORT_ADR-005 — Alcance definitivo de `@pelayo2010/types`

> **Rango normativo:** Evidencia de decisión (no normativo por sí mismo; la norma es la ADR) · **Estado:** Vigente · **Registro:** `DOCUMENT_REGISTRY.md`

- **ADR resuelta:** [ADR-005](adr/ADR-005-alcance-de-types.md)
- **Estado resultante:** **Aceptado**
- **Alternativa seleccionada:** **A — mantener `@pelayo2010/types` con alcance estructural estricto, ratificada con carta de alcance cerrada**
- **Fecha:** 2026-07-27
- **Responsable:** Propietario de la arquitectura de ConfÍA Core
- **Evidencia empleada:** ADR-001/002/003/004/006 aceptadas y sus informes, `SOURCE_READ_N1_NOKAI_PROJECT.md`, `SOURCE_INVENTORY_IDENTITY.md`, `ARCHITECTURE_BASELINE_V1.md`, `ADR_RESOLUTION_PLAN.md`, el propio ADR-005
- **Lecturas nuevas de origen:** ninguna

---

## 1. Alternativa seleccionada

`@pelayo2010/types` **se mantiene** como hoja de dependencia cero del nivel 1, con
alcance taxativo:

**Admitido (lista cerrada):** vocabulario estructural sin semántica de negocio
(`UUID`, `Timestamp`, `ISODateString`, utilidades de tipo puras) y el núcleo de
error serializable `CoreError` con `Result<T, E>`, por mandato de ADR-004.

**Prohibido (lista cerrada):** modelos de dominio, entidades, agregados y value
objects (ADR-003); DTOs, eventos y contratos (reservados a `@pelayo2010/contracts`
por ADR-001); puertos; cualquier valor de runtime — clases, fábricas,
validadores (ADR-002); cualquier dependencia externa.

**Criterio de admisión por símbolo:** sin semántica de negocio **y** ≥2 paquetes
consumidores **y** cero dependencias. Los tres, o el símbolo se queda en su
paquete dueño.

**Régimen de publicación:** el paquete no se publica vacío. Existe *in-tree*
hasta contener al menos el `CoreError` de ADR-004.

La ratificación aporta lo que §7 no tenía: alcance taxativo, umbral y régimen de
revisión objetivo. No es una reiteración de la recomendación.

---

## 2. Evaluación de cada alternativa

### A — Mantener con alcance estructural estricto *(seleccionada)*

| Eje | Valoración |
|---|---|
| Ventajas | Hoja de dependencia cero; grafo acíclico garantizado por construcción; coste marginal; define sin ambigüedad el nivel 1 del orden de build. |
| Inconvenientes | El de «paquete potencialmente vacío» **queda anulado**: ADR-004 le asigna contenido obligatorio. |
| Riesgos | Erosión por acumulación de símbolos dudosos. Mitigado por la lista cerrada de prohibiciones y el criterio de admisión triple. |
| Compatibilidad | 001 ✔ · 002 ✔ · 003 ✔ · 004 ✔ · 006 ✔ |
| Impacto en la migración | Bajo y habilitante: el nivel 1 es el primero de la secuencia oficial (§1 de la baseline) y ya puede migrarse. |
| Mantenibilidad | Alta: superficie mínima, sin dependencias, sin cadencia externa. |
| Complejidad | Mínima: el paquete ya existe, compila y está configurado con cero dependencias. |

### B — Fusionar con `contracts`

| Eje | Valoración |
|---|---|
| Ventajas | Un paquete menos; vocabulario de datos agrupado. |
| Inconvenientes | **`contracts` no existe.** Ata el nivel 1 a la cadencia de versiones de los contratos y a su eventual dependencia de validación. |
| Riesgos | Acoplar la raíz del grafo a la capa más volátil. |
| Compatibilidad | **Incompatible con ADR-001**: exigiría adelantar el disparador de creación de `@pelayo2010/contracts`, reabriendo un ADR aceptado. |
| Impacto en la migración | Bloquearía el nivel 1 hasta que exista una frontera de red real. |
| Mantenibilidad | Baja: cambios de contrato forzarían versiones del vocabulario base. |
| Complejidad | Alta. |

**Descartada por imposibilidad material.**

### C — Integrar en `ports`

| Eje | Valoración |
|---|---|
| Ventajas | Una sola frontera declarativa. |
| Inconvenientes | Quien sólo necesite `UUID` arrastra toda la superficie de puertos. |
| Riesgos | Invierte el grafo: el nivel 1 pasaría a depender del nivel 2. Ruta directa a ciclos. |
| Compatibilidad | Choca con ADR-004 (el `CoreError` debe ser importable por los propios puertos que devuelven `Result<T, CoreError>`: se crearía una autorreferencia) y con la separación estructura/comportamiento sostenida por ADR-003. |
| Impacto en la migración | Alto y negativo. |
| Mantenibilidad | Baja. |
| Complejidad | Media, con riesgo de ciclos que sólo aparecen al activar project references. |

**Descartada.**

### D — Eliminar

| Eje | Valoración |
|---|---|
| Ventajas | Menos paquetes vacíos que gobernar. |
| Inconvenientes | Duplicación de utilidades en cada paquete, o alojarlas en `kernel`, que perdería su rol de composición. |
| Riesgos | Reintroducir la hoja neutra más adelante con breaking changes en todos los imports. |
| Compatibilidad | **Incompatible con ADR-004**, que sitúa expresamente el `CoreError` serializable en `types`. Eliminarlo exigiría revocar un ADR aceptado. |
| Impacto en la migración | Dejaría `Result<T, CoreError>` sin hogar en el nivel 1. |
| Mantenibilidad | Baja. |
| Complejidad | Alta por el retroceso posterior. |

**Descartada por imposibilidad normativa.**

---

## 3. Justificación por evidencia verificable

1. **ADR-004 aceptada (alternativa E)** sitúa el núcleo de error serializable en
   `@pelayo2010/types` y `Result<T, CoreError>` en los puertos. Esto (a) garantiza
   contenido al paquete, anulando el único inconveniente de A, y (b) hace
   inaplicables C y D.
2. **ADR-003 aceptada (alternativa E)** rechaza expresamente elevar semántica de
   negocio a `types` y asigna dueño semántico a cada modelo. Define por exclusión
   la lista de prohibiciones.
3. **ADR-001 aceptada (alternativa E)** reserva nombre y posición de
   `@pelayo2010/contracts` sin crearlo. B es materialmente imposible sin adelantar el
   disparador.
4. **ADR-002 aceptada (alternativa E)** exige cero dependencias de runtime en los
   niveles 1-2 y sitúa la validación en `adapters`. Confirma la prohibición de
   valores de runtime dentro de `types`.
5. **`SOURCE_READ_N1_NOKAI_PROJECT.md` §2 (fila `types`)**: el origen canónico no
   tiene módulo `types`. Esta evidencia **no** favorece D: el origen es un
   monopaquete con 5 subpaths, donde la hoja neutra es innecesaria porque no hay
   fronteras de paquete que cruzar. El destino es un monorepo de 18 paquetes
   (§3.3, incompatibilidad de granularidad) y sí las tiene. La ausencia del
   módulo en origen se explica por la granularidad, no por su inutilidad.
6. **`SOURCE_READ_N1_NOKAI_PROJECT.md` §1.1**: `src/core/package.json` L29-31,
   `peerDependencies` sólo con `typescript`, cero dependencias de runtime. La
   disciplina exigida a `types` está validada en producción en el origen.
7. **`SOURCE_INVENTORY_IDENTITY.md`**: el destino no contiene hoy ningún tipo
   admisible. La decisión no invalida trabajo existente ni fuerza migración alguna.

---

## 4. Matriz de compatibilidad

| ADR | Estado | Compatibilidad de ADR-005 | Verificación |
|---|---|---|---|
| **ADR-001** — contracts diferido | Aceptado | **Compatible y respetuosa.** Los DTOs y contratos quedan prohibidos en `types` y explícitamente reservados a `contracts`; su ausencia hoy no los reubica en `types`. | No se adelanta el disparador de creación. |
| **ADR-002** — validación en frontera | Aceptado | **Compatible.** `types` no admite validadores ni valores de runtime; la validación sigue siendo obligatoria en `adapters`. Cero dependencias intactas. | La frontera de validación no se mueve. |
| **ADR-003** — propiedad semántica | Aceptado | **Compatible.** Ratifica el rechazo a la alternativa C de ADR-003: ningún modelo de dominio entra en `types`; cada modelo conserva su dueño y la cadena descendente desde `identity`. | La propiedad semántica no se altera. |
| **ADR-004** — `CoreError` serializable | Aceptado | **Ejecuta el mandato.** `CoreError` y `Result<T, E>` son el contenido obligatorio de `types`, sin runtime. | No se amplía la lista de variantes, recortada por ADR-004. |
| **ADR-006** — acceso de sólo lectura | Aceptado | **Cumplida.** La decisión se apoya en la lectura ya ejecutada; no se ha vuelto a leer el origen ni se ha tocado Nokai. | Cero lecturas nuevas. |

**Ningún ADR aceptado se reabre, edita ni contradice.**

---

## 5. Verificaciones expresas solicitadas

| Verificación | Resultado |
|---|---|
| No contradice la propiedad semántica de ADR-003 | **Confirmado.** La lista de prohibiciones excluye entidades, agregados y value objects; cada modelo conserva su paquete dueño. |
| No adelanta la creación de `@pelayo2010/contracts` | **Confirmado.** Se descarta la alternativa B precisamente por ello; los DTOs quedan reservados, no reubicados. |
| Mantiene la validación de frontera de ADR-002 | **Confirmado.** `types` no puede contener validadores ni valores de runtime; la frontera sigue en `adapters`. |
| No reabre ADR aceptados | **Confirmado.** Las alternativas que lo exigían (B respecto a ADR-001, D respecto a ADR-004) fueron descartadas por esa razón. |

---

## 6. Riesgos aceptados

1. **Erosión progresiva del alcance.** Con el tiempo puede intentarse colar
   símbolos con semántica de negocio. Aceptado y mitigado: lista de prohibiciones
   cerrada y criterio de admisión triple, verificables por revisión.
2. **Paquete de superficie muy pequeña.** `types` puede quedar en unos pocos
   símbolos. Aceptado: se decide expresamente que no existe umbral numérico de
   existencia; el mandato de ADR-004 basta.
3. **Frontera fina entre «estructural» y «de negocio».** Casos límite (por
   ejemplo, un identificador tipado por dominio) requerirán juicio. Aceptado: se
   resuelven aplicando el criterio (b) de ≥2 consumidores.
4. **`types` no publicado durante un tiempo.** Aceptado: es un paquete interno
   hasta contener el núcleo de error.

## 7. Riesgos descartados

1. **«Normalizar paquetes vacíos como estado indefinido»** — descartado: ADR-004
   garantiza contenido y se prohíbe publicar vacío.
2. **«Reintroducir la hoja neutra más adelante con breaking changes»** —
   descartado: al no eliminar ni fusionar, no hay retroceso que revertir.
3. **Ciclos por dependencia hacia `ports`** — descartado con la alternativa C.
4. **Acoplamiento a la cadencia de `contracts`** — descartado con la alternativa B.
5. **Entrada de dependencias externas en el nivel 1** — descartado por la lista
   de prohibiciones, coherente con ADR-002.

---

## 8. Impacto sobre ADR-007

- **ADR-007 queda como la única ADR abierta** y sin dependencias de entrada
  pendientes. Su prioridad pasa de Baja a **Alta** en `ADR_INDEX.md` §3.
- ADR-005 le entrega dos insumos concretos: (a) `types` es un paquete real con
  contenido obligatorio, luego **tiene cadencia propia que versionar**, y (b) al
  ser la raíz del grafo, cualquier cambio suyo es potencialmente breaking para
  todo el Core — dato decisivo en el debate lockstep vs versionado independiente.
- Material de evidencia ya disponible para ADR-007: SemVer en vigor y lockstep de
  paquete único en el origen (`CORE_CLOSURE.md` L96-104) y la colisión de nombre
  `@pelayo2010/core` (`SOURCE_READ_N1_NOKAI_PROJECT.md` §3.1), que corresponde
  resolver allí.
- Con ADR-007 cerrada quedaría cumplido **F-12** y el Architecture Freeze v1
  dependería sólo de trabajo documental y de verificación (F-03 completo, F-05,
  F-06, F-10, F-11).

---

## 9. Archivos modificados

| Archivo | Cambio |
|---|---|
| `core/docs/adr/ADR-005-alcance-de-types.md` | Estado → `Aceptado`; añadida la resolución con alcance admitido/prohibido, criterio de admisión, respuesta a las tres preguntas pendientes, alternativas descartadas y evidencia |
| `core/docs/ADR_INDEX.md` | Estado de ADR-005, grafo de dependencias, tabla de prioridad (ADR-007 → Alta), orden de resolución y registro §6 |
| `core/docs/ARCHITECTURE_BASELINE_V1.md` | §5 (B-05 cerrada), §6.1/§6.2 (ADR-005 deja de depender de Nokai y pasa a cerrada), §7 (F-08 cumplido, estado del freeze) |
| `core/docs/ADR_DECISION_REPORT_ADR-005.md` | **Nuevo** — este informe |

Ningún otro archivo del repositorio ha sido tocado.

## 10. Confirmación expresa

- **No se ha modificado código.** Ningún archivo bajo `src/`, `core/packages/**`,
  configuración de build, `package.json`, `tsconfig` ni `.changeset`.
- **No se ha migrado ningún componente ni archivo.**
- **No se ha alterado el Core de Nokai** ni ningún proyecto externo; no se ha
  realizado ninguna lectura nueva del origen.
- **No se han creado ADR nuevos.**
- **No se han alterado decisiones previamente aceptadas.**
- **No se han introducido hipótesis sin respaldo en la evidencia citada.**
