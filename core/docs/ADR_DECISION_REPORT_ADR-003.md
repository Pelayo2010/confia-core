# ADR_DECISION_REPORT_ADR-003 — Modelos de dominio compartidos

> **Rango normativo:** Evidencia de decisión (no normativo por sí mismo; la norma es la ADR) · **Estado:** Vigente · **Registro:** `DOCUMENT_REGISTRY.md`

- **ADR resuelta:** [ADR-003](adr/ADR-003-modelos-dominio-compartidos.md)
- **Estado resultante:** **Aceptado**
- **Alternativa seleccionada:** **E — Propiedad semántica jerárquica con `identity` como raíz, sin paquete transversal nuevo**
- **Fecha:** 2026-07-27
- **Responsable:** Propietario de la arquitectura de ConfÍA Core
- **Evidencia empleada:** `SOURCE_READ_N1_NOKAI_PROJECT.md`, `SOURCE_INVENTORY_IDENTITY.md`, `ARCHITECTURE_BASELINE_V1.md`, `ADR_RESOLUTION_PLAN.md`, el propio ADR-003
- **Lecturas nuevas realizadas:** ninguna

---

## 1. Alternativa seleccionada

Un modelo de dominio tiene **un único paquete dueño** (el que posee su semántica);
los demás lo importan. Dentro del nivel de identidad las aristas sólo van en
sentido descendente `identity → authentication → authorization →
relationship-authorization → session`. Los modelos sin dueño semántico único
quedan **reservados a `@pelayo2010/contracts`** (nombre ya reservado por ADR-001), no
se crea `@pelayo2010/domain`, no se eleva semántica de negocio a `@pelayo2010/types` y no
se duplican modelos salvo en la frontera de proceso.

---

## 2. Contraste de cada alternativa con la evidencia

### A — Dueño único por semántica; los demás importan

| Eje | Valoración |
|---|---|
| Ventajas | Cohesión máxima; sin paquetes artificiales; es el patrón **observado en el origen**. |
| Inconvenientes | Dependencias horizontales entre dominios; el orden de build deja de ser libre. |
| Riesgos | Ciclo si alguien invierte una arista. Mitigado: sentido único + `tsc -b`. |
| Compatibilidad ADR | 001 ✔ · 002 ✔ · 004 ✔ · 006 ✔ |
| Esfuerzo de migración | Bajo: reproduce la disposición del origen. |
| Mantenibilidad | Alta si la jerarquía es explícita; media si queda implícita. |

Evidencia: `SOURCE_READ_N1_NOKAI_PROJECT.md` §2 — los tipos viven junto a su
dominio (`session/sessionModel.ts`, `identity/identityPort.ts`,
`notifications/types.ts`, `vision/poseTypes.ts`) y la única arista cruzada
verificada (`sessionModel.ts` L15-20 → `contracts/pipeline`) es descendente. El
origen lleva 132 ficheros y 175 exports sin ciclos declarados: A es viable.

### B — Paquete `@pelayo2010/domain` transversal

| Eje | Valoración |
|---|---|
| Ventajas | Rompe ciclos por construcción; punto único de auditoría. |
| Inconvenientes | Paquete no previsto; **el origen no lo tiene**; tiende a absorber todo el dominio. |
| Riesgos | Monolito de dominio; 19.º paquete sin criterio de admisión. |
| Compatibilidad ADR | Colisiona con ADR-001, que ya reservó `contracts` para exactamente ese hueco. |
| Esfuerzo de migración | Medio-alto: re-partición extra sobre la ya exigida por §3.3. |
| Mantenibilidad | Baja a medio plazo. |

**Descartada:** duplicaría el papel reservado a `@pelayo2010/contracts` sin evidencia
de necesidad en el origen.

### C — Elevar los modelos compartidos a `@pelayo2010/types`

| Eje | Valoración |
|---|---|
| Ventajas | Sin paquete nuevo; hoja de dependencia cero ya existente. |
| Inconvenientes | Contradice §2.1 de `CORE_PACKAGE_ARCHITECTURE.md`; vacía de sentido `types`. |
| Riesgos | `types` se convierte en el monolito que B evitaba, pero en el nivel 1. |
| Compatibilidad ADR | Choca con ADR-004 (que fija `types` = vocabulario estructural + `CoreError`) y prejuzga ADR-005. |
| Esfuerzo de migración | Bajo en apariencia, muy alto al revertir. |
| Mantenibilidad | Baja. |

**Descartada.** Refutada además empíricamente: el origen canónico **no tiene
módulo `types`** (`SOURCE_READ_N1_NOKAI_PROJECT.md` §2, fila `types`: «Ausente en
origen»). No hay nada que elevar.

### D — Duplicar el modelo en cada dominio con mapeo en frontera

| Eje | Valoración |
|---|---|
| Ventajas | Independencia total; sin ciclos. |
| Inconvenientes | Duplicación y deriva; coste de mapeo permanente. |
| Riesgos | Divergencia silenciosa entre copias del mismo concepto. |
| Compatibilidad ADR | Compatible pero redundante: ADR-002 ya obliga a mapear **sólo** en la frontera externa. |
| Esfuerzo de migración | Alto y recurrente. |
| Mantenibilidad | Baja. |

**Descartada** como regla general; se conserva únicamente donde ADR-002 ya la
impone (frontera de proceso).

### E — Seleccionada

Toma A como regla, fija la jerarquía que A dejaba implícita, y delega el residuo
sin dueño en la reserva normativa de ADR-001 en lugar de crear un paquete nuevo.
Esfuerzo de migración: bajo. Mantenibilidad: alta, porque el grafo es verificable
por build y el inventario de paquetes queda cerrado.

---

## 3. Impactos analizados expresamente

**Core ya implementado en el origen.** N-1 contiene `@pelayo2010/core@1.0.0`, cerrado
y en modo mantenimiento (`CORE_CLOSURE.md` L12-18). Es una base de lectura estable
y su disposición de modelos es la referencia empírica de esta decisión, no un
destino a copiar literalmente.

**Separación en 18 paquetes.** La decisión **no amplía** el inventario oficial
(§2 de la baseline). Convierte la incompatibilidad de granularidad (§3.3 del
informe de lectura) en un problema puramente de re-partición, sin variable
adicional de "¿cuántos paquetes?".

**`Result<T, CoreError>` (ADR-004) frente a las excepciones del origen.** El
conflicto de §3.2 afecta a `framework/errors.ts`, que es **infraestructura de
error**, no un modelo de dominio. ADR-003 no lo toca ni lo reabre: los modelos se
migran por adaptación, y la jerarquía `FrameworkError` no entra en el Core como
tal. Ningún ADR aceptado se ve alterado.

**Colisión del nombre `@pelayo2010/core`.** Ajena a esta decisión. Es un asunto de
publicación y queda remitida a ADR-007.

**Independencia respecto a React, Supabase y verticales.** Se preserva y se
refuerza: la regla de propiedad mantiene los modelos dentro de paquetes de
dominio, y el origen ya demuestra que esa disposición convive con la prohibición
de React/Supabase/DOM (`README.md` L46-52) y con adapters situados fuera del Core
(`verticals/nokai/**`).

---

## 4. Compatibilidad con los ADR aceptados

| ADR | Compatibilidad |
|---|---|
| **ADR-001** (contracts diferido) | **Refuerza.** Los modelos sin dueño semántico se asignan a la reserva ya existente en vez de crear un paquete competidor. No adelanta la creación de `contracts`. |
| **ADR-002** (validación en frontera) | **Neutra-positiva.** La duplicación con mapeo se limita a la frontera donde ADR-002 ya obliga a validar. Cero dependencias de runtime intactas. |
| **ADR-004** (`CoreError` serializable) | **Compatible.** No introduce semántica de negocio en `types` ni excepciones en el Core; `types` conserva el alcance que ADR-004 le fijó. |
| **ADR-006** (acceso de sólo lectura) | **Cumplida.** La decisión se apoya exclusivamente en la lectura ya ejecutada; no se ha vuelto a leer el origen. |

Ningún ADR aceptado se reabre ni se modifica.

---

## 5. Riesgos aceptados

1. **Rigidez de la cadena descendente.** Si la evolución del dominio exige una
   arista ascendente, habrá que sustituir esta ADR. Aceptado: `tsc -b` lo detecta
   como fallo de build, no como deriva silenciosa.
2. **Presión sobre el disparador de ADR-001.** Los modelos transversales sin dueño
   se acumulan en su paquete de origen hasta que `contracts` se active. Aceptado y
   acotado: cada caso queda documentado al migrarse.
3. **Inventario nominal no cerrado.** La lista definitiva de modelos compartidos se
   fija durante la migración, no aquí. Aceptado: la regla es independiente de la lista.
4. **Discrepancia de forma con el origen en errores.** Persiste (§3.2) y se resuelve
   por adaptación, fuera del alcance de esta ADR.

## 6. Riesgos descartados

1. **Ciclos entre dominios** — eliminados por construcción con el sentido único.
2. **Erosión de `@pelayo2010/types`** — descartada la alternativa C de forma explícita.
3. **`@pelayo2010/domain` monolítico** — descartada la alternativa B; inventario cerrado.
4. **Deriva por duplicación** — descartada la alternativa D como regla general.

---

## 7. Impacto sobre ADR-005 y ADR-007

- **ADR-005 (alcance de `types`)** — **desbloqueada y prácticamente predeterminada.**
  Sus tres precondiciones (001, 003, 004) están cerradas. ADR-003 aporta la
  respuesta negativa a «¿modelos compartidos en `types`?» y la evidencia de que el
  origen no tiene módulo `types`. Es la siguiente ADR elegible.
- **ADR-007 (versionado)** — **desbloqueada.** El acoplamiento entre dominios queda
  fijado como cadena descendente, lo que hace discutible el versionado independiente
  con datos concretos. Entra además como material la evidencia del origen: SemVer en
  vigor y lockstep de paquete único (`CORE_CLOSURE.md` L96-104), más la colisión de
  nombre `@pelayo2010/core` (§3.1), que corresponde resolver allí.

---

## 8. Archivos modificados

| Archivo | Cambio |
|---|---|
| `core/docs/adr/ADR-003-modelos-dominio-compartidos.md` | Estado → `Aceptado`; añadida alternativa E, evidencia, respuesta a preguntas pendientes y alcance excluido |
| `core/docs/ADR_INDEX.md` | Estado de ADR-003, grafo de dependencias, tabla de prioridad, orden de resolución y registro §6 |
| `core/docs/ARCHITECTURE_BASELINE_V1.md` | §4 (M-02 levantada), §5 (M-02 cerrada), §6.1/§6.2 (ADR-003 deja de depender de Nokai y pasa a cerrada), §7 (F-08 parcial, F-09 cumplido) |
| `core/docs/ADR_DECISION_REPORT_ADR-003.md` | **Nuevo** — este informe |

Ningún otro archivo del repositorio ha sido tocado.

## 9. Confirmación expresa

- **No se ha modificado código.** Ningún archivo bajo `src/`, `core/packages/**`,
  configuración de build, `package.json`, `tsconfig` ni `.changeset`.
- **No se ha migrado ningún archivo.**
- **No se ha alterado el Core de Nokai** ni ningún proyecto externo.
- **No se han creado ADR nuevos.**
- **No se han reabierto ADR aceptados.**
- **No se han realizado lecturas adicionales del origen.**
