# ADR_006_POST_ACCEPTANCE_AUDIT.md — Auditoría posterior a la aceptación de ADR-006

> **Rango normativo:** Verificación (no normativo) · **Estado:** Vigente · **Registro:** `DOCUMENT_REGISTRY.md`

- **Tipo de documento:** informe de verificación (no normativo)
- **Fecha:** 2026-07-27
- **Alcance:** consistencia documental del corpus tras aceptar ADR-006
- **Restricciones respetadas:** no se modifica ningún documento existente, no se
  resuelve ningún ADR, no se toca código, ni Nokai ni PetMindAI
- **Corpus revisado:** `core/CORE_BOOTSTRAP_PLAN.md`,
  `core/docs/CORE_PACKAGE_ARCHITECTURE.md`, `core/docs/CORE_ARCHITECTURE_AUDIT.md`,
  `core/docs/ARCHITECTURE_BASELINE_V1.md`, `core/docs/ADR_INDEX.md`,
  `core/docs/ADR_RESOLUTION_PLAN.md`, `core/docs/MIGRATION_TYPES_REPORT.md`,
  `core/docs/README.md`, `core/docs/adr/ADR-001…ADR-007`,
  `core/docs/ADR_DECISION_REPORT_ADR-006.md`

---

## 1. Resumen ejecutivo

La aceptación de ADR-006 **no ha introducido ninguna inconsistencia crítica** en la
gobernanza documental. Los tres documentos actualizados (ADR-006, `ADR_INDEX.md`,
`ARCHITECTURE_BASELINE_V1.md`) son coherentes entre sí y con la jerarquía normativa
declarada en el baseline §3.

Sí existen **desfases de lectura previsibles y esperados** en documentos que, por
diseño, no se han tocado: el plan de resolución y la auditoría anterior describen a
ADR-006 como `Propuesto` y como bloqueo vigente. No son contradicciones normativas
—ambos documentos tienen rango inferior al ADR aceptado y al baseline— pero sí
desfases de lectura que deben corregirse en la próxima revisión documental.

Veredicto:

| Comprobación solicitada | Resultado |
| --- | --- |
| 1. Referencias contradictorias al antiguo estado | **Desfases informativos**, no contradicciones normativas (D-1 a D-4) |
| 2. Grafo de dependencias entre ADR | **Válido y sin cambios** |
| 3. Roadmap de resolución | **Correcto**; sólo avanza de Fase A a frontera A/B |
| 4. Otros ADR implícitamente resueltos o invalidados | **Ninguno**; los seis siguen `Propuesto` |
| 5. Baseline ↔ bootstrap ↔ arquitectura | **Consistente**; sin nuevas divergencias |
| 6. Criterios F-01…F-12 | **Siguen correctos**; cambia el estado de F-04 y F-07, no su redacción |

---

## 2. Impacto documental de ADR-006

### 2.1 Lo que la aceptación cambia realmente

1. **Estado de un ADR.** ADR-006 pasa de `Propuesto` a `Aceptado` (alternativa A,
   acceso directo de sólo lectura, con fallback ordenado a B). Es la primera norma
   de rango 1 del corpus según la jerarquía del baseline §3.
2. **Levanta el bloqueo de debate**, no el de cierre, sobre ADR-001, ADR-002,
   ADR-003, ADR-005 y ADR-007. El cierre sigue condicionado a que exista inventario
   real de origen.
3. **Constituye la gobernanza mínima** (anexo A del informe de decisión): rol de
   Propietario de la arquitectura, procedimiento de aceptación y registro en
   `ADR_INDEX.md` §6. Esto cierra A-02 y habilita cualquier cambio de estado futuro.
4. **Introduce condiciones vinculantes** (sólo lectura, filtro de acoplamiento,
   inventario antes que migración, congelación acotada por lote, fallback a B,
   prohibición permanente de la alternativa C).

### 2.2 Lo que la aceptación no cambia

- No autoriza ninguna migración de código, en ningún nivel, incluido el nivel 1.
- No altera la secuencia oficial de migración (baseline §1) ni el inventario de 18
  paquetes (baseline §2).
- No modifica el grafo de dependencias entre paquetes ni las reglas de importación.
- No crea `@pelayo2010/contracts` ni ningún paquete.
- No cambia el estado de ningún otro ADR.

---

## 3. Referencias actualizadas correctamente

| Documento | Referencia | Verificación |
| --- | --- | --- |
| `adr/ADR-006-…md` | Cabecera con estado `Aceptado`, fecha, responsable, alternativa elegida e informe asociado | Correcta y completa |
| `adr/ADR-006-…md` §Decisión | Alternativa A con 6 condiciones vinculantes y descarte razonado de B, C y D | Correcta; cumple el criterio de aceptación 3 del plan §7 |
| `ADR_INDEX.md` §1 | Tabla con ADR-006 en **Aceptado** (2026-07-27, alternativa A) | Correcta |
| `ADR_INDEX.md` §2 | Grafo marcado `[ACEPTADA]` sin alterar las aristas | Correcta |
| `ADR_INDEX.md` §3 | Prioridad de ADR-006 = "Resuelta (2026-07-27)" | Correcta |
| `ADR_INDEX.md` §4 | Orden de resolución con ADR-006 marcado como aceptado | Correcta |
| `ADR_INDEX.md` §5 regla 6 | Firma por el Propietario de la arquitectura con informe asociado | Correcta; coherente con el anexo A |
| `ADR_INDEX.md` §6 | Registro de decisiones con fila para ADR-006 | Correcta; es el registro exigido por la gobernanza |
| `ARCHITECTURE_BASELINE_V1.md` §4 | Estado actual: ADR-006 `Aceptado`; los seis restantes congelados | Correcta |
| `ARCHITECTURE_BASELINE_V1.md` §4 | Precisión sobre la regla 5 (gobernanza constituida) | Correcta; resuelve la circularidad previa |
| `ARCHITECTURE_BASELINE_V1.md` §5 | A-05 reclasificada como "habilitada por ADR-006"; A-02 marcada como cerrada | Correcta en el fondo (ver I-1 sobre la forma) |
| `ARCHITECTURE_BASELINE_V1.md` §6.1/§7 | F-04 y F-07 cumplidos; freeze aún no declarable | Correcta |
| `ADR_DECISION_REPORT_ADR-006.md` | Análisis, alternativas, justificación, impacto, riesgos residuales y acciones habilitadas | Correcto; incluye el anexo A de gobernanza |

No se ha encontrado ninguna referencia que declare ADR-006 como `Aceptado` con una
alternativa distinta de A, ni ninguna fecha o responsable divergente.

---

## 4. Posibles inconsistencias detectadas

### 4.1 Desfases de lectura (documentos no actualizados, rango inferior)

| Ref. | Documento y lugar | Texto desfasado | Severidad | Por qué no es contradicción normativa |
| --- | --- | --- | --- | --- |
| D-1 | `ADR_RESOLUTION_PLAN.md` §4 (ficha ADR-006), §5 (tabla de riesgo), §7, §9.1 | "Estado actual: Propuesto (bloqueante externo)", "Llevar a decisión ya" | Media | Rango 6-7 en la jerarquía; el estado real lo fija el ADR aceptado y el índice |
| D-2 | `ADR_RESOLUTION_PLAN.md` §9.2 | "mientras no exista rol y procedimiento, ningún ADR puede cambiar de estado" | Media | Superado por el anexo A del informe de decisión; el baseline §4 ya lo precisa |
| D-3 | `CORE_ARCHITECTURE_AUDIT.md` C-03, §matriz, §conclusión, AUD-07 | "bloqueo externo total", "ninguna migración autorizada", "¿plan de contingencia si no se concede el acceso?" | Baja | La auditoría es diagnóstico datado, rango 5, explícitamente no normativa |
| D-4 | `MIGRATION_TYPES_REPORT.md` | Motivo del cierre "sin migración" formulado como imposibilidad de acceso al origen | Baja | Es evidencia histórica (rango 6); su reapertura corresponde a la fase de inventario |

Los cuatro son **desfases de fecha, no conflictos de norma**: la jerarquía del
baseline §3 los resuelve por prevalencia sin necesidad de editar nada.

### 4.2 Observaciones sobre los documentos sí actualizados

| Ref. | Observación | Severidad |
| --- | --- | --- |
| I-1 | En `ARCHITECTURE_BASELINE_V1.md` §5 la referencia **A-02 aparece dos veces**: una en su fila original (todavía descrita como abierta) y otra en una fila nueva marcada como cerrada. La tabla se titula "inconsistencias que permanecen abiertas", por lo que una entrada cerrada dentro de ella es ambigua | Baja — corregir en la próxima revisión del baseline |
| I-2 | AUD-07 de la auditoría (contingencia si no se concede el acceso) queda **respondido de facto** por la condición 5 de ADR-006 (fallback a B), pero ningún documento lo declara cerrado | Informativa |
| I-3 | La condición 4 de ADR-006 (congelación funcional acotada por lote) es una obligación operativa sobre Nokai que **ningún documento de proceso recoge todavía**; deberá incorporarse al procedimiento de migración cuando éste se escriba | Informativa |
| I-4 | El baseline §7 no añade un criterio de freeze para verificar el cumplimiento de las condiciones vinculantes de ADR-006 (filtro de acoplamiento, inventario previo). No es un defecto de F-01…F-12, pero sí una laguna futura | Informativa |

Ninguna de estas observaciones se corrige aquí.

---

## 5. Verificación punto por punto

### 5.1 Grafo de dependencias entre ADR (comprobación 2)

Sigue siendo válido. La aceptación **marca un nodo, no reescribe aristas**:

```text
ADR-006 [ACEPTADA] ── desbloquea (debate) ──► ADR-001, ADR-002, ADR-003, ADR-005, ADR-007
ADR-001 ──► ADR-002, ADR-004, ADR-005, ADR-007
ADR-002 ──► ADR-004
ADR-003 ──► ADR-005, ADR-007
ADR-004 ──► ADR-005
```

- El grafo sigue siendo acíclico.
- ADR-005 sigue siendo el sumidero y no puede cerrarse antes que 001, 003 y 004.
- ADR-004 sigue siendo el único nodo cuyo contenido no depende del origen.
- La versión del grafo en `ADR_INDEX.md` §2 y la de `ADR_RESOLUTION_PLAN.md` §3
  coinciden entre sí tras la actualización.

### 5.2 Roadmap de resolución (comprobación 3)

El roadmap A/B/C **no requiere rediseño**. Su estado avanza así:

| Fase | Elemento | Estado tras ADR-006 |
| --- | --- | --- |
| A | Paso 0 · Constitución de gobernanza | Cumplido en su versión mínima (anexo A) |
| A | ADR-006 a decisión | **Cumplido** (`Aceptado`) |
| A | ADR-004 a debate abierto | **Pendiente** — es el trabajo útil disponible ahora |
| B | ADR-001 → 002 → 003 → cierre de 004 | Debate desbloqueado; cierre condicionado al inventario |
| C | ADR-005, ADR-007 | Sin cambios |

El criterio de salida de Fase A ("ADR-006 en estado distinto de `Propuesto` y
procedimiento de aceptación publicado") **se cumple**, salvo por el elemento de
debate de ADR-004, que es actividad y no estado. La Fase B no puede iniciarse en su
parte de cierre porque su precondición real no es ADR-006 aceptado, sino el
**inventario de origen publicado** — matiz que ADR-006 §Decisión, condición 3,
refuerza explícitamente.

### 5.3 Ningún otro ADR resuelto o invalidado (comprobación 4)

Verificado uno a uno: ADR-001, ADR-002, ADR-003, ADR-004, ADR-005 y ADR-007
conservan el estado `Propuesto` en su cabecera y en `ADR_INDEX.md` §1. Ninguno ha
sido invalidado:

- Ninguna alternativa de otro ADR queda descartada por ADR-006. La prohibición de
  la alternativa C es interna a ADR-006 (reescritura del origen) y no prejuzga el
  diseño de `contracts`, del validador ni de la taxonomía de errores.
- El área de cada ADR `Propuesto` sigue **congelada** según el baseline §4, regla 2.
- No se ha implementado por adelantado ninguna alternativa preferida (baseline §4,
  regla 4): no hay cambios de código ni de estructura de paquetes.

### 5.4 Baseline ↔ bootstrap ↔ arquitectura (comprobación 5)

Consistente. La aceptación no toca los tres ejes donde estos documentos se
relacionan:

| Eje | Fuente vigente | ¿Afectado por ADR-006? |
| --- | --- | --- |
| Secuencia de migración | Baseline §1 (= arquitectura §5) | No |
| Inventario de paquetes | Baseline §2 (18 paquetes) | No |
| Grafo y reglas de importación | Arquitectura §3 (matriz prevalece) | No |
| Rango del bootstrap | Baseline §3 (histórico) | No |
| Suspensión de "dominio → dominio" (M-02) | Condicionada a ADR-003 | No; ADR-003 sigue abierta |

La contradicción histórica C-01 (bootstrap §8 vs arquitectura §5) permanece
resuelta por prevalencia, exactamente igual que antes.

### 5.5 Criterios F-01…F-12 (comprobación 6)

La redacción de los doce criterios **sigue siendo correcta**; ADR-006 cambia el
estado de cumplimiento de dos de ellos y no obliga a reformular ninguno.

| Criterio | Estado antes | Estado ahora | Comentario |
| --- | --- | --- | --- |
| F-01 secuencia única | Cumplido | Cumplido | Sin cambio |
| F-02 inventario de paquetes | Cumplido | Cumplido | Sin cambio |
| F-03 jerarquía + cabeceras de estado | Parcial | Parcial | Falta cabecera de estado en varios documentos |
| F-04 rol y procedimiento de aceptación | No cumplido | **Cumplido** | Anexo A del informe de decisión |
| F-05 disparadores de ADR + plantilla | No cumplido | No cumplido | Alcanzable ya; `adr/TEMPLATE.md` no existe |
| F-06 trazabilidad D-xx ↔ ADR-xxx | No cumplido | No cumplido | A-04 sigue abierta; D-05 sin dueño |
| F-07 ADR-006 con dueño, fecha y modalidad | No cumplido | **Cumplido** | Estado ≠ `Propuesto` |
| F-08 ADR-001/003/005 fuera de `Propuesto` | No cumplido | No cumplido | Requiere inventario de origen |
| F-09 ninguna regla concede lo que un ADR debate | No cumplido | No cumplido | M-02 sigue viva hasta ADR-003 |
| F-10 grafo sin ciclos + project references | No verificado | No verificado | Alcanzable ya |
| F-11 reglas de importación verificables | No cumplido | No cumplido | M-05 abierta |
| F-12 versionado ratificado | No cumplido | No cumplido | Depende de ADR-007 |

**Architecture Freeze v1 sigue sin poder declararse.** Restan F-03 (completar),
F-05, F-06, F-08, F-09, F-10, F-11 y F-12. De ellos, sólo F-08 y F-12 dependen del
inventario de origen; los demás son alcanzables sin Nokai.

---

## 6. Cambios que deberán realizarse sólo cuando se resuelvan futuros ADR

Ninguno de estos cambios se ejecuta ahora. Se registran con su disparador.

| # | Cambio pendiente | Documento a tocar | Disparador |
| --- | --- | --- | --- |
| P-01 | Actualizar la ficha de ADR-006 y las tablas de riesgo/fases a estado `Aceptado`; declarar cumplido el criterio de salida de Fase A | `ADR_RESOLUTION_PLAN.md` §4, §5, §6, §9 | Próxima revisión documental (no requiere ADR) |
| P-02 | Reclasificar C-03 y AUD-07 como cerradas o históricas | `CORE_ARCHITECTURE_AUDIT.md` | Próxima revisión documental (no requiere ADR) |
| P-03 | Deduplicar la entrada A-02 en la tabla §5 y separar "abiertas" de "cerradas" | `ARCHITECTURE_BASELINE_V1.md` §5 | Próxima revisión del baseline |
| P-04 | Publicar la gobernanza mínima como documento propio y añadir `adr/TEMPLATE.md` y los disparadores de ADR | nuevo documento + `ADR_INDEX.md` §5 | Cierre de F-05 / M-06 / B-03 |
| P-05 | Reabrir `MIGRATION_TYPES_REPORT.md` con resultado distinto de "sin migración" | `MIGRATION_TYPES_REPORT.md` | Inventario de origen publicado |
| P-06 | Crear (o no) el nivel 2 `contracts` en la secuencia e inventario oficiales | Baseline §1 y §2 | **ADR-001** aceptada |
| P-07 | Cerrar M-02: dejar de conceder "dominio → dominio ✓" o ratificarlo | Arquitectura §3 (matriz) + baseline §5 | **ADR-003** resuelta |
| P-08 | Fijar el hogar del validador runtime y su dependencia permitida | Arquitectura §3 y §4 | **ADR-002** resuelta |
| P-09 | Fijar la forma canónica del error y su paquete anfitrión | Arquitectura + `ports` (firma de puertos) | **ADR-004** cerrada |
| P-10 | Ratificar o revocar el alcance de `@pelayo2010/types` (§7 de la arquitectura) | Arquitectura §7 + baseline §2 | **ADR-005** resuelta |
| P-11 | Ratificar versionado y publicación frente a la configuración `.changeset` existente (M-04) | Bootstrap §4-§5 (histórico) + baseline | **ADR-007** resuelta |
| P-12 | Asignar dueño a D-05 (`vision`) y corregir la falsa correspondencia D-05 ↔ ADR-005 (A-04) | `ADR_INDEX.md` + arquitectura §8 | Decisión de alcance de producto |
| P-13 | Incorporar las condiciones vinculantes de ADR-006 (filtro de acoplamiento, inventario previo, congelación por lote) al procedimiento de migración | futuro documento de procedimiento | Antes del primer lote de migración |

---

## 7. Siguiente ADR elegible

Según el roadmap de `ADR_RESOLUTION_PLAN.md` §6 y el grafo de `ADR_INDEX.md` §2:

- **Siguiente ADR elegible para resolución: ADR-004 — Taxonomía de errores del Core.**
  Es el único ADR cuyo contenido **no depende del inventario de origen**, ya estaba
  previsto como trabajo de Fase A y su cierre formal está alineado con Fase B (tras
  ADR-001 y ADR-002). Puede llevarse hasta borrador cerrado de forma inmediata.
- **Siguiente ADR en orden de dependencia: ADR-001 — ¿Existe `@pelayo2010/contracts`?**
  Su debate está desbloqueado por ADR-006, pero su **cierre exige** el inventario de
  al menos una frontera real con sus DTOs (precondición B.1). No es elegible para
  aceptación hasta que ese inventario exista y esté publicado.

Recomendación de secuencia inmediata, sin resolver nada aquí:

```text
1. Ejecutar el acceso de sólo lectura y publicar el inventario de origen (condición 3 de ADR-006)
2. En paralelo: llevar ADR-004 a borrador cerrado
3. Con inventario disponible: ADR-001 → ADR-002 → ADR-003 → cierre de ADR-004
4. Después: ADR-005 → ADR-007
```

---

## 8. Lo que este documento no hace

- No modifica ningún documento existente del corpus.
- No resuelve, cierra ni cambia el estado de ningún ADR.
- No declara Architecture Freeze v1.
- No autoriza ninguna migración ni genera código.
- No accede a Nokai ni a PetMindAI.