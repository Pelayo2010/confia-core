# ADR-006 — Acceso al origen real (Nokai) para inventariar tipos de dominio

- **Identificador:** ADR-006
- **Estado:** **Aceptado**
- **Origen:** `CORE_PACKAGE_ARCHITECTURE.md` §8, decisión D-06
- **Fecha de apertura:** 2026-07-27
- **Fecha de aceptación:** 2026-07-27
- **Responsable:** Propietario de la arquitectura de ConfÍA Core
- **Alternativa elegida:** **A — acceso directo de sólo lectura al repositorio Nokai**, con
  fallback ordenado a **B** (exportación puntual acordada) si A no se habilita en plazo.
- **Informe de decisión:** `../ADR_DECISION_REPORT_ADR-006.md`

## Contexto

El Core técnico validado reside en Nokai. El repositorio actual de ConfÍA Core no
tiene acceso a ese código: la migración de `@pelayo2010/types` se detuvo precisamente
porque el material de origen no es alcanzable desde aquí.

## Problema

Sin acceso al origen no puede realizarse ningún inventario real de tipos, modelos
ni contratos, y por tanto ninguna migración de dominio puede empezar. Varias ADRs
dependen de datos que sólo existen en Nokai.

## Alternativas posibles

### A. Acceso directo de sólo lectura al repositorio Nokai
- **Ventajas:** inventario exacto y verificable; migración literal y trazable.
- **Desventajas:** requiere permisos y coordinación; riesgo de arrastrar
  acoplamientos sin filtrar.

### B. Exportación puntual de un subconjunto acordado
- **Ventajas:** control sobre qué entra; menos ruido.
- **Desventajas:** foto estática que se desactualiza; sesgo en la selección previa.

### C. Redefinir los tipos desde cero en el Core, sin mirar el origen
- **Ventajas:** diseño limpio, sin deuda heredada.
- **Desventajas:** contradice el mandato de "Core ya validado"; alto riesgo de
  divergencia con producción; no es migración, es reescritura.

### D. Espejo sincronizado del origen dentro del repositorio
- **Ventajas:** siempre actualizado; permite diffs durante la migración.
- **Desventajas:** complejidad de tooling; duplica código y confunde la propiedad.

## Riesgos

- Bloqueo indefinido de todo el programa de migración.
- Divergencia entre el Core migrado y el Core real en producción.
- Migrar acoplamientos (React, Supabase, UI) por copia sin criterio.

## Impacto sobre el Core

Es el bloqueante de mayor prioridad: sin resolverlo, ADR-001 a ADR-005 y ADR-007
carecen de datos para cerrarse.

## Paquetes afectados

Todos.

## Dependencias implicadas

- Bloquea a **ADR-001**, **ADR-002**, **ADR-003**, **ADR-005**, **ADR-007**.
- No depende de ninguna otra ADR.

## Preguntas pendientes

1. ¿Quién autoriza el acceso y bajo qué modalidad?
2. ¿Nokai sigue evolucionando durante la migración? ¿Hay congelación?
3. ¿Existe ya documentación de sus contratos que evite leer el código?

## Criterios necesarios para decidir

- Confirmación de propiedad y permisos sobre Nokai.
- Política de congelación o de sincronización durante la migración.
- Modalidad de acceso técnicamente viable desde este entorno.

## Decisión

Se adopta la **alternativa A: acceso directo de sólo lectura al repositorio Nokai**,
concedido al entorno de trabajo de ConfÍA Core y usado exclusivamente para
**inventariar y migrar de forma literal y filtrada**, nunca para copiar en bloque.

Condiciones vinculantes de la aceptación:

1. **Sólo lectura.** ConfÍA Core no escribe en Nokai en ninguna circunstancia.
2. **Filtro de acoplamiento obligatorio.** Nada que dependa de React, Supabase, UI,
   APIs HTTP o del framework anfitrión entra en el Core; el filtro se aplica en el
   inventario, antes de cualquier copia.
3. **Inventario antes que migración.** El acceso habilita primero un inventario
   escrito por dominio; ninguna migración empieza sin ese inventario publicado.
4. **Congelación funcional acotada.** Durante cada lote de migración, el área de
   Nokai correspondiente no recibe cambios estructurales; el resto de Nokai sigue
   evolucionando con normalidad.
5. **Fallback.** Si el acceso directo no se habilita, se degrada a la alternativa B
   (exportación puntual de un subconjunto acordado, con fecha de foto registrada),
   sin reabrir esta ADR: B es la degradación prevista de A, no una decisión nueva.
6. **Prohibición expresa.** Queda descartada de forma permanente la reescritura a
   ciegas (alternativa C) mientras el mandato sea "migrar un Core ya validado".

Alternativas descartadas: **B** como opción principal (foto estática que envejece),
**C** (contradice el mandato: es reescritura, no migración) y **D** (espejo
sincronizado: duplica propiedad del código y añade tooling sin valor en esta fase).

Consecuencia inmediata: se levanta el bloqueo de **debate** sobre ADR-001, ADR-002,
ADR-003, ADR-005 y ADR-007; su **cierre** sigue condicionado a que el inventario
real exista. Ninguna migración de código se autoriza por esta ADR.
