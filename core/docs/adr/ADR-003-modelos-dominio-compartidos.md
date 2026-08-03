# ADR-003 — ¿Dónde viven los modelos de dominio compartidos por varios dominios?

- **Identificador:** ADR-003
- **Estado:** **Aceptado** (alternativa E: propiedad semántica jerárquica con `identity` como raíz; sin paquete transversal nuevo)
- **Fecha de aceptación:** 2026-07-27
- **Responsable:** Propietario de la arquitectura de ConfÍA Core
- **Informe asociado:** [`ADR_DECISION_REPORT_ADR-003.md`](../ADR_DECISION_REPORT_ADR-003.md)
- **Origen:** `CORE_PACKAGE_ARCHITECTURE.md` §8, decisión D-03
- **Fecha de apertura:** 2026-07-27

## Contexto

`identity`, `authentication`, `authorization`, `relationship-authorization` y
`session` comparten conceptos (identidad, sujeto, principal, relación). La regla
vigente prohíbe ciclos entre paquetes, incluso de sólo tipos.

## Problema

Un modelo usado por dos o más dominios no tiene dueño obvio. Colocarlo en
cualquiera de ellos crea una dependencia cruzada que puede volverse cíclica.

## Alternativas posibles

### A. Dueño único por semántica; los demás importan
- **Ventajas:** cohesión máxima; sin paquetes artificiales.
- **Desventajas:** genera dependencias horizontales; el orden de build entre
  dominios deja de ser libre; riesgo real de ciclo.

### B. Paquete `@pelayo2010/domain` (o similar) para modelos transversales
- **Ventajas:** rompe ciclos por construcción; punto único de auditoría.
- **Desventajas:** paquete nuevo no previsto en el bootstrap; tiende a crecer
  hasta absorber todo el dominio.

### C. Elevar los modelos compartidos a `@pelayo2010/types`
- **Ventajas:** no requiere paquete nuevo; hoja de dependencia cero ya existente.
- **Desventajas:** contradice frontalmente §2.1 (nada de semántica de negocio en
  `types`); vacía de sentido la definición del paquete.

### D. Duplicar el modelo en cada dominio con mapeo en la frontera
- **Ventajas:** independencia total entre dominios; sin ciclos.
- **Desventajas:** duplicación, deriva entre copias y coste de mapeo constante.

## Riesgos

- Ciclos de tipos que sólo aparecen al activar project references.
- Erosión de la definición de `types` si se elige C.
- Un `domain` monolítico si se elige B sin criterio de admisión.

## Impacto sobre el Core

Define el orden de build del nivel 6 y la posibilidad de publicar los dominios de
identidad de forma independiente.

## Paquetes afectados

`identity`, `authentication`, `authorization`, `relationship-authorization`,
`session`, `types`, y un eventual paquete nuevo.

## Dependencias implicadas

- Interactúa con **ADR-005** (recomendación sobre `types`, en `CORE_PACKAGE_ARCHITECTURE.md` §7).
- Condiciona **ADR-007** (versionado independiente vs lockstep).

## Preguntas pendientes

1. ¿Cuáles son exactamente los modelos compartidos? (requiere inventario en origen)
2. ¿`identity` es el dominio raíz natural del que dependen los demás?
3. ¿Se acepta añadir paquetes no previstos en el bootstrap?

## Criterios necesarios para decidir

- Inventario de modelos de dominio y sus consumidores reales — bloqueado por ADR-006.
- Mapa de dependencias observado, no supuesto.
- Criterio de admisión escrito para cualquier paquete transversal nuevo.

---

## Resolución (2026-07-27)

### E. (Añadida en el análisis de resolución) Propiedad semántica jerárquica con `identity` como raíz, sin paquete transversal nuevo

Combinación disciplinada de **A** (dueño único por semántica) con la reserva
normativa de **ADR-001**, y rechazo explícito de **B**, **C** y **D**:

1. **Regla de propiedad.** Todo modelo de dominio tiene **un único paquete dueño**,
   el que posee su semántica. Los demás dominios lo **importan**, no lo copian.
2. **Raíz del nivel de identidad.** `@pelayo2010/identity` es el dominio raíz. El
   orden de dependencia permitido dentro del nivel es estrictamente descendente:
   `identity → authentication → authorization → relationship-authorization → session`.
   Ninguna arista en sentido contrario, ni siquiera de sólo tipos.
3. **Modelos sin dueño semántico único.** Si un modelo es consumido por dos o más
   dominios y **no** puede atribuirse a ninguno, no se crea un paquete nuevo: queda
   **reservado a `@pelayo2010/contracts`**, cuyo nombre y posición ya están reservados
   por ADR-001. Hasta que ese disparador se active, el modelo permanece en su
   paquete de origen y su carácter transversal se documenta.
4. **`@pelayo2010/types` no recibe semántica de negocio.** Se rechaza la alternativa C.
   `types` conserva únicamente vocabulario estructural y el `CoreError` serializable
   aceptado en ADR-004.
5. **No se crea `@pelayo2010/domain`.** Se rechaza la alternativa B: el inventario oficial
   de paquetes (§2 de `ARCHITECTURE_BASELINE_V1.md`) no se amplía.
6. **No se duplica.** Se rechaza la alternativa D salvo en la frontera de proceso,
   donde el mapeo ya es obligatorio por ADR-002.
7. **Verificación.** El grafo debe permanecer acíclico y comprobable con
   `tsc -b` sobre las project references; una arista ascendente es un fallo de build,
   no una convención.

### Evidencia que sustenta la elección

- `SOURCE_READ_N1_NOKAI_PROJECT.md` §2: el origen canónico **no tiene módulo
  `types`**; sitúa cada tipo junto a su dominio (`session/sessionModel.ts`,
  `identity/identityPort.ts`, `notifications/types.ts`, `vision/poseTypes.ts`).
  Esto refuta empíricamente la alternativa C.
- `SOURCE_READ_N1_NOKAI_PROJECT.md` §2 y §5: los modelos verdaderamente
  transversales del origen (`AthleteTwinV1`, `SportRegistryV1`, `pipeline`) viven
  en `contracts/`, no en un paquete `domain`. Esto refuta la alternativa B y
  confirma el punto 3.
- `SOURCE_READ_N1_NOKAI_PROJECT.md` §5: la única arista cruzada verificada es
  `session/sessionModel.ts` L15-20 → `contracts/pipeline`, descendente. El origen
  no exhibe ciclos entre dominios: la alternativa A es viable en la práctica.
- `SOURCE_READ_N1_NOKAI_PROJECT.md` §2: `identity/identityPort.ts` L28-59 define
  `IdentityPort`, `AuthenticationPort` y `AuthorizationPort` **en el mismo módulo
  `identity`**, sin conocer Supabase ni JWT. Es la evidencia directa de que
  `identity` es la raíz semántica del nivel (pregunta pendiente 2 del ADR).
- `SOURCE_INVENTORY_IDENTITY.md`: el repositorio destino no contiene ningún
  modelo de dominio propio, por lo que la decisión no invalida trabajo existente.

### Respuesta a las preguntas pendientes

1. **¿Cuáles son los modelos compartidos?** Los nominados en §5 de
   `SOURCE_READ_N1_NOKAI_PROJECT.md`. La lista se cierra al ejecutar la migración,
   no aquí.
2. **¿`identity` es el dominio raíz?** Sí, por evidencia directa (punto 2).
3. **¿Se aceptan paquetes no previstos en el bootstrap?** No. El inventario de 18
   paquetes queda cerrado por esta decisión.

### Alcance excluido

- La re-partición de los 12 módulos del origen en los 18 paquetes del destino
  (incompatibilidad de granularidad, §3.3 del informe de lectura) es un plan de
  migración, no esta decisión.
- La colisión de nombre `@pelayo2010/core` (§3.1) queda fuera; corresponde a ADR-007.
- La ubicación de los puertos (distribuidos por dominio en el origen vs paquete
  `ports` en el destino) no se decide aquí: esta ADR gobierna **modelos**, no puertos.

### Estado

- **Estado:** **Aceptado** (alternativa E)
- **Fecha de aceptación:** 2026-07-27
- **Responsable:** Propietario de la arquitectura de ConfÍA Core
- **Informe asociado:** [`ADR_DECISION_REPORT_ADR-003.md`](../ADR_DECISION_REPORT_ADR-003.md)
