# ADR_DECISION_REPORT_ADR-007 — Estrategia de versionado y publicación

> **Rango normativo:** Evidencia de decisión (no normativo por sí mismo; la norma es la ADR) · **Estado:** Vigente · **Registro:** `DOCUMENT_REGISTRY.md`

- **ADR resuelta:** [ADR-007](adr/ADR-007-estrategia-de-versionado.md)
- **Estado resultante:** **Aceptado**
- **Alternativa seleccionada:** **E — Lockstep del Core en dos fases, con publicación diferida por disparador y espacio de nombres saneado**
- **Fecha:** 2026-07-27
- **Responsable:** Propietario de la arquitectura de ConfÍA Core
- **Evidencia empleada:** ADR-001 a ADR-006 aceptadas y sus informes, `SOURCE_READ_N1_NOKAI_PROJECT.md`, `SOURCE_INVENTORY_IDENTITY.md`, `ARCHITECTURE_BASELINE_V1.md`, `ADR_RESOLUTION_PLAN.md`, `CORE_BOOTSTRAP_PLAN.md` §4, el propio ADR-007
- **Lecturas nuevas del origen:** **ninguna.** No se demostró necesidad objetiva: las tres preguntas pendientes del ADR se responden con la evidencia ya consolidada o se difieren expresamente.

---

## 1. Alternativa seleccionada

**Fase 0 — Workspace interno (vigente desde hoy).** Ningún paquete se publica.
Todos permanecen en `0.0.0`, `private`, consumidos por referencias de workspace.
`.changeset` se conserva configurado pero no se ejecuta ninguna release. Coste de
versionado: cero.

**Disparador de salida (objetivo y verificable):** existe un consumidor fuera de
este workspace que necesita el Core como paquete instalable, **nominado por
escrito**. Antes de ese hecho, publicar está prohibido.

**Fase 1 — Lockstep.** Todos los paquetes comparten una única versión
sincronizada y se publican juntos. Un cambio incompatible en cualquier paquete
produce major para todo el Core. Primera publicación en `0.1.0`.

**Espacio de nombres.** ConfÍA Core no publicará el nombre `@pelayo2010/core`. Publica
nombres por paquete (`@pelayo2010/types`, `@pelayo2010/ports`, `@pelayo2010/kernel`, …).

---

## 2. Evaluación de cada alternativa

### A — Versionado independiente por paquete

| Eje | Valoración |
|---|---|
| Ventajas | Los consumidores actualizan sólo lo necesario; changelog preciso por paquete. |
| Inconvenientes | Matriz de compatibilidad de 18 entradas; el propio ADR admite que un major en `ports` propaga major a todos los afectados, diluyendo la ventaja. |
| Riesgos | Adoptar A sin tooling y acabar con versiones desincronizadas a mano (riesgo enunciado en el ADR). |
| Compatibilidad | **Tensión con ADR-003 y ADR-005.** La cadena descendente `identity → … → session` y `types` como raíz del grafo hacen que la mayoría de cambios relevantes propaguen a todo el Core: el lockstep sería de facto, pero con el coste administrativo de A. |
| Mantenibilidad | Baja: la matriz hay que mantenerla aunque casi siempre coincida. |
| Esfuerzo de adopción | Alto: exige automatización de propagación que hoy no existe. |
| Efectos en la migración | Negativo: cada paquete migrado obligaría a decidir su versión inicial y su compatibilidad. |

**Descartada.** Ventaja nominal, coste real.

### B — Lockstep puro, publicando ya

| Eje | Valoración |
|---|---|
| Ventajas | Compatibilidad trivial; release simple; sin matriz. Es el régimen validado en el origen. |
| Inconvenientes | Majors ruidosos que no afectan a la mayoría de consumidores. |
| Riesgos | **Publicar antes de tener consumidores y quedar atado a compatibilidad prematura** (riesgo explícito del ADR). Hoy no hay ningún consumidor externo activo sobre este repositorio. |
| Compatibilidad | Compatible con todos los ADR aceptados. |
| Mantenibilidad | Alta. |
| Esfuerzo de adopción | Bajo. |
| Efectos en la migración | Negativos si se publica ya: cada migración parcial quedaría congelada en una API pública prematura. |

**Descartada en su forma pura**; adoptada como régimen de Fase 1.

### C — Híbrido: lockstep por capa, independiente entre capas

| Eje | Valoración |
|---|---|
| Ventajas | Equilibrio teórico entre precisión y simplicidad. |
| Inconvenientes | Reglas difíciles de explicar y de automatizar (según el propio ADR). |
| Riesgos | Ambigüedad en paquetes que cruzan capas; reglas no verificables por build. |
| Compatibilidad | Compatible en lo formal, pero **sin demanda demostrada**: no hay ni un consumidor que se beneficie de la distinción por capas. |
| Mantenibilidad | Media-baja. |
| Esfuerzo de adopción | Alto. |
| Efectos en la migración | Añade una decisión de capa a cada paquete migrado. |

**Descartada.** Complejidad sin demanda respaldada por evidencia.

### D — Sin publicación, consumo sólo por workspace

| Eje | Valoración |
|---|---|
| Ventajas | Coste de versionado cero mientras no haya consumidores externos. |
| Inconvenientes | No sirve cuando otras verticales consuman el Core como paquete. |
| Riesgos | Dejarlo indefinido equivale a no decidir. |
| Compatibilidad | Compatible con todos los ADR. |
| Mantenibilidad | Alta a corto plazo, insuficiente a medio. |
| Esfuerzo de adopción | Nulo: es el estado actual. |
| Efectos en la migración | Óptimos: permite migrar sin congelar API pública. |

**Descartada en su forma pura** —`CORE_CLOSURE.md` L112-114 nombra consumidores
previstos, luego la publicación llegará—; adoptada como régimen de Fase 0.

### E — Seleccionada

Toma D como fase presente y B como régimen permanente, con un disparador objetivo
entre ambas y la resolución del espacio de nombres. Ventajas: cero coste hoy,
compatibilidad trivial mañana, ninguna decisión sin evidencia. Inconveniente:
introduce un cambio de régimen futuro, mitigado porque el paso `0.0.0 → 0.1.0` no
rompe a nadie (no hay consumidores en Fase 0). Esfuerzo de adopción: nulo hoy,
bajo en el disparador. Mantenibilidad: alta.

---

## 3. Resolución explícita de la colisión `@pelayo2010/core`

**Hecho verificado.** El origen ya publica el nombre: `src/core/package.json` L2 →
`"@pelayo2010/core"`, versión `1.0.0`, cerrado y certificado
(`SOURCE_READ_N1_NOKAI_PROJECT.md` §1.1 y §3.1).

**Resolución: abstención unilateral.**

1. **ConfÍA Core no publicará jamás el nombre `@pelayo2010/core`.** La colisión se
   resuelve renunciando al nombre, no disputándolo.
2. Por construcción, **la resolución no exige tocar el origen**: se satisface la
   restricción de no alterar el Core de Nokai. No hay que renombrar, deprecar ni
   despublicar nada allí.
3. El espacio de nombres de este repositorio son los nombres por paquete del
   inventario oficial. Ninguno colisiona: el origen es un paquete único con 5
   subpaths, no un scope poblado.
4. **Series de versiones independientes.** El `1.0.0` del origen no obliga a este
   repositorio a arrancar por encima. Se ratifica el arranque en `0.0.0` y la
   primera publicación en `0.1.0`.
5. El artefacto del origen queda calificado como **heredado y congelado**
   (`CORE_CLOSURE.md` L12-18, modo mantenimiento): fuente de lectura, no línea de
   versionado de este repositorio.
6. Si algún día se necesitara un meta-paquete agregador, **no** podrá llamarse
   `@pelayo2010/core`; requerirá una ADR sustitutiva que fije otro nombre.

**Estabilidad futura del espacio de nombres y del grafo.** El scope `@pelayo2010/*`
queda repartido en nombres por paquete estables y disjuntos del artefacto
heredado. El grafo no se ve afectado: el lockstep versiona, no reordena
dependencias; la raíz sigue siendo `types` (ADR-005) y la cadena descendente sigue
siendo la de ADR-003.

---

## 4. Convivencia con la estructura de 18 paquetes e impacto en la migración

- El origen es un monopaquete con 5 subpaths y lockstep de facto
  (`CORE_CLOSURE.md` L96-104). El destino son 18 paquetes.
- **La Fase 1 preserva la semántica de release del origen** mientras multiplica la
  granularidad de compilación e importación: la re-partición (§3.3 del informe de
  lectura) es de módulos, no de líneas de versión. Un problema menos que resolver
  durante la migración.
- **Impacto en la migración: netamente favorable.** Durante toda la Fase 0 se puede
  migrar, reorganizar y renombrar sin publicar y, por tanto, sin generar breaking
  changes para nadie. Es el régimen que menos restringe la migración de los cuatro.
- No se hereda ni se continúa la numeración del origen.
- El **snapshot de API pública** que el origen usa como gate (`CORE_CLOSURE.md`
  L88) queda registrado como precedente del criterio de «cambio de contrato» que
  el bootstrap §4 dejaba indefinido; su instrumentación es trabajo de migración,
  no de esta decisión.

---

## 5. Matriz de compatibilidad

| ADR | Estado | Compatibilidad de ADR-007 | Verificación |
|---|---|---|---|
| **ADR-001** — `contracts` diferido | Aceptado | **Compatible y coherente.** Sin paquete `contracts`, no hay cadencia propia de contratos que justificar; la dependencia declarada en el ADR queda satisfecha por ausencia. El lockstep no adelanta su creación. | No se crea ni se versiona `contracts`. |
| **ADR-002** — validación en frontera | Aceptado | **Neutra.** El versionado no introduce dependencias de runtime ni desplaza la frontera de validación. | Cero dependencias intactas. |
| **ADR-003** — propiedad semántica | Aceptado | **Compatible y confirmatoria.** La cadena descendente `identity → … → session` es precisamente el argumento que hace inevitable el lockstep; ADR-007 lo formaliza en vez de fingir independencia. | No se altera ninguna arista del grafo. |
| **ADR-004** — `CoreError` serializable | Aceptado | **Neutra.** No afecta a la forma del error ni al uso de `Result<T, CoreError>`. | Sin cambios en la taxonomía. |
| **ADR-005** — alcance de `types` | Aceptado | **Compatible.** Como raíz del grafo, cualquier cambio en `types` sería breaking para todo el Core: el lockstep refleja esa realidad en lugar de ocultarla tras versiones independientes. No modifica el alcance del paquete. | `types` conserva su carta de alcance. |
| **ADR-006** — acceso de sólo lectura | Aceptado | **Cumplida.** Decisión apoyada íntegramente en la lectura ya ejecutada; cero lecturas nuevas; ninguna acción sobre el origen. | Nokai intacto. |

---

## 6. Verificaciones obligatorias

| Verificación | Resultado |
|---|---|
| No contradice ADR-001 | **Confirmado.** No se crea `contracts` ni se le asigna cadencia. |
| No contradice ADR-002 | **Confirmado.** No introduce dependencias ni mueve la validación. |
| No contradice ADR-003 | **Confirmado.** Se apoya en su cadena descendente; no altera la propiedad semántica. |
| No contradice ADR-004 | **Confirmado.** Sin efecto sobre la taxonomía de errores. |
| No contradice ADR-005 | **Confirmado.** Sin efecto sobre el alcance de `types`. |
| No contradice ADR-006 | **Confirmado.** Sin lecturas nuevas; modalidad de sólo lectura respetada. |
| No requiere reabrir ningún ADR aceptado | **Confirmado.** Las cuatro alternativas descartadas se descartaron sin tocar ninguna decisión previa. |
| No exige modificar el Core de Nokai para ser válida | **Confirmado.** La colisión se resuelve por abstención unilateral: ConfÍA Core renuncia al nombre; el origen no requiere cambio alguno. |

---

## 7. Riesgos aceptados

1. **Majors ruidosos en Fase 1.** Un cambio incompatible en un paquete periférico
   producirá major para todo el Core. Aceptado: con la cadena descendente de
   ADR-003 y `types` como raíz, la mayoría de cambios relevantes propagarían de
   todos modos.
2. **Cambio de régimen futuro (Fase 0 → Fase 1).** Aceptado: el salto
   `0.0.0 → 0.1.0` no rompe a nadie porque en Fase 0 no hay consumidores externos.
3. **Registro de publicación sin decidir.** Aceptado deliberadamente: no hay
   evidencia que lo determine y fijarlo hoy sería una hipótesis sin respaldo.
4. **Renuncia definitiva al nombre `@pelayo2010/core`.** Aceptado: el coste es
   cosmético frente al de una disputa de nombres entre dos artefactos vivos.
5. **Riesgo de parálisis por miedo a majors globales** (enunciado en el ADR).
   Aceptado y mitigado: en Fase 0 no existe, y el criterio de «cambio de contrato»
   tiene precedente objetivo en el snapshot de API pública del origen.

## 8. Riesgos descartados

1. **Versiones desincronizadas a mano** — descartado con la alternativa A.
2. **Publicar antes de tener consumidores y quedar atado a compatibilidad
   prematura** — descartado por la Fase 0 y el disparador nominado.
3. **Colisión de nombres en el registro** — descartado por abstención; los nombres
   por paquete son disjuntos del artefacto heredado.
4. **Herencia forzosa de la numeración del origen** — descartado: series
   independientes y no comparables.
5. **Matriz de compatibilidad de 18 entradas** — descartada por el lockstep.
6. **Bloqueo de la migración por compromisos de compatibilidad** — descartado: la
   Fase 0 permite migrar sin publicar.

---

## 9. ¿Queda cerrado el Freeze v1?

**No, pero deja de estar bloqueado por decisiones.**

- **F-12 queda cumplido**: el versionado y la publicación quedan ratificados y el
  bootstrap §4 corregido (lockstep en lugar de versionado independiente),
  coherente con `.changeset`, que se conserva sin ejecutar durante la Fase 0.
- **Las siete ADR del registro están aceptadas.** No queda ninguna decisión
  arquitectónica abierta.
- **Criterios cumplidos:** F-01, F-02, F-03 (parcial), F-04, F-07, F-08, F-09, F-12.
- **Criterios restantes:** **F-03 (completo)** — cabecera de estado en cada
  documento del corpus; **F-05** — plantilla `adr/TEMPLATE.md` y disparadores de
  creación de ADR; **F-06** — trazabilidad D-xx ↔ ADR-xxx íntegra y dueño para
  D-05; **F-10** — grafo sin ciclos verificado con `tsc -b` y project references
  coincidentes; **F-11** — reglas de importación redactadas de forma verificable.
- Ninguno de los cinco depende de una decisión: son trabajo documental y de
  verificación mecánica. El Freeze v1 puede declararse en cuanto se completen.

---

## 10. Archivos modificados

| Archivo | Cambio |
|---|---|
| `core/docs/adr/ADR-007-estrategia-de-versionado.md` | Estado → `Aceptado`; añadida la alternativa E con las dos fases, la resolución de la colisión de nombre, la convivencia con los 18 paquetes, alternativas descartadas, evidencia y respuesta a las tres preguntas pendientes |
| `core/docs/ADR_INDEX.md` | Estado de ADR-007, grafo de dependencias, tabla de prioridad, orden de resolución, registro §6 y nota de cierre del registro completo |
| `core/docs/ARCHITECTURE_BASELINE_V1.md` | §5 (M-04 cerrada), §6.1/§6.2 (ADR-007 cerrada), §7 (F-12 cumplido, recuento de criterios y declaración final actualizada) |
| `core/docs/ADR_DECISION_REPORT_ADR-007.md` | **Nuevo** — este informe |

Ningún otro archivo del repositorio ha sido tocado.

## 11. Confirmación expresa

- **No se ha modificado código.** Ningún archivo bajo `src/`, `core/packages/**`,
  configuración de build, `package.json`, `tsconfig` ni `.changeset`. En
  particular, **no se ha cambiado ninguna versión de ningún `package.json`**: la
  Fase 0 coincide con el estado actual del repositorio.
- **No se ha migrado ningún componente ni archivo.**
- **No se ha alterado el Core de Nokai**, ni se ha realizado ninguna lectura nueva
  del origen.
- **No se han creado ADR nuevos.**
- **No se han alterado decisiones previamente aceptadas.**
- **No se han introducido hipótesis sin respaldo en la evidencia citada.**
