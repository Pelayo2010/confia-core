# ADR_DECISION_REPORT_ADR-006.md — Informe de decisión

> **Rango normativo:** Evidencia de decisión + anexo A de gobernanza (vinculante por remisión) · **Estado:** Vigente · **Registro:** `DOCUMENT_REGISTRY.md`

- **ADR resuelta:** ADR-006 — Acceso al origen real (Nokai)
- **Resultado:** **Aceptada** · alternativa **A** (acceso directo de sólo lectura), con
  fallback ordenado a **B** (exportación puntual acordada)
- **Fecha:** 2026-07-27 · **Responsable:** Propietario de la arquitectura de ConfÍA Core
- **Estado del documento:** Normativo (registro de decisión)
- **Alcance:** documental. No se modifica código, ni paquetes, ni Nokai, ni PetMindAI.

---

## 1. Selección del ADR elegible

`ADR_RESOLUTION_PLAN.md` §2.3 fija el orden: Paso 0 (gobernanza) → **ADR-006** →
ADR-004 → ADR-001 → ADR-002 → ADR-003 → ADR-005 → ADR-007.

ADR-006 es el primer ADR elegible porque:

1. Es el único sin dependencias de entrada en el grafo (`ADR_INDEX.md` §2).
2. Desbloquea cinco decisiones posteriores (001, 002, 003, 005, 007).
3. Su contenido es organizativo: se decide **cómo obtener acceso**, no requiere el
   inventario que sólo existe después.
4. Su coste de reversión es bajo mientras no se haya migrado código.

El Paso 0 no es un ADR; se resuelve en el **anexo A** de este informe como condición
previa exigida por `ARCHITECTURE_BASELINE_V1.md` §4 regla 5.

---

## 2. Análisis realizado

- Lectura del corpus normativo: `ADR_INDEX.md`, `ARCHITECTURE_BASELINE_V1.md`,
  `CORE_PACKAGE_ARCHITECTURE.md`, `CORE_ARCHITECTURE_AUDIT.md`,
  `ADR_RESOLUTION_PLAN.md`, `MIGRATION_TYPES_REPORT.md` y el propio ADR-006.
- Constatación del estado real: 18 paquetes creados, todos con `src/index.ts` vacío;
  `MIGRATION_TYPES_REPORT.md` cierra con "sin tipos migrados" por falta de origen.
- Contraste con los criterios de aceptación de `ADR_RESOLUTION_PLAN.md` §7 para ADR-006.

Conclusión del análisis: el bloqueo no es de diseño sino de suministro de material.
Cualquier alternativa que no ponga el código de origen al alcance del inventario
mantiene el programa detenido o lo convierte en otra cosa (reescritura).

---

## 3. Alternativas consideradas

| Alt. | Descripción | Veredicto |
| --- | --- | --- |
| A | Acceso directo de sólo lectura al repositorio Nokai | **Elegida** |
| B | Exportación puntual de un subconjunto acordado | Reservada como fallback |
| C | Redefinir los tipos desde cero sin mirar el origen | Descartada (prohibida) |
| D | Espejo sincronizado del origen dentro del repositorio | Descartada |

---

## 4. Justificación de la decisión (alternativa A)

**Criterio arquitectónico.** El mandato del proyecto es contener un Core *ya
validado*. Migrar exige comparar con el original: sin lectura del origen no hay
trazabilidad entre lo migrado y lo que funciona en producción. A es la única
alternativa que produce una migración verificable símbolo a símbolo.

**Mantenibilidad.** El acceso continuo permite *diffs* durante toda la migración y
repetir el inventario por lotes. B obliga a re-pedir exportaciones cada vez que el
origen cambia, y cada foto envejece desde el instante en que se toma.

**Desacoplamiento.** El riesgo de A —arrastrar acoplamientos a React, Supabase o UI—
no se mitiga limitando el acceso, sino con el filtro de admisión ya definido en
`CORE_PACKAGE_ARCHITECTURE.md` y ratificado como condición 2 de la aceptación. La
decisión separa explícitamente *ver todo el origen* de *admitir en el Core*.

**Escalabilidad.** La migración es multinivel (18 paquetes, 7 niveles). Un canal de
lectura estable escala a todos los lotes; una exportación puntual escala mal y
multiplica la coordinación administrativa.

**Compatibilidad con la visión de ConfÍA Core.** El Core aspira a ser dependencia de
varias verticales; su credibilidad se apoya en que su contenido derive de un Core
probado. A preserva esa cadena de custodia; C la rompe.

**Elección de B como fallback y no como opción principal.** Degradar a B si A no se
habilita en plazo evita el peor escenario —bloqueo indefinido— sin reabrir la ADR:
B es un subconjunto operativo de A con peor frescura, no una arquitectura distinta.

---

## 5. Por qué se descartan las demás alternativas

- **B como principal.** Foto estática: se desactualiza, introduce sesgo de selección
  previa (alguien decide qué se ve antes de inventariar) e impide detectar
  acoplamientos en el código que no se exportó. Aceptable sólo como degradación.
- **C (reescritura a ciegas).** Contradice frontalmente el mandato "Core ya validado"
  y está listada en `ADR_RESOLUTION_PLAN.md` §7 como **riesgo no aceptable**. Produce
  divergencia silenciosa con producción y convierte una migración de riesgo acotado
  en un desarrollo nuevo sin cobertura funcional.
- **D (espejo sincronizado).** Duplica el código y con él la propiedad semántica:
  dos fuentes de verdad, ambigüedad sobre dónde se corrige un fallo, y coste de
  tooling que no aporta nada que A no dé ya con lectura directa.

---

## 6. Impacto esperado

| Ámbito | Impacto |
| --- | --- |
| **Bootstrap** (`CORE_BOOTSTRAP_PLAN.md`) | Ninguno normativo: es documento histórico (rango 7). Su plan de migración desde Nokai queda ejecutable, pero subordinado a la secuencia oficial del baseline §1. Sin edición. |
| **Arquitectura** (`CORE_PACKAGE_ARCHITECTURE.md`) | La decisión D-06 §8 pasa a resuelta. El filtro de admisión (sin React/Supabase/UI/APIs) se eleva a condición vinculante de acceso. Sin edición: el índice de ADR y este informe registran el cambio. |
| **Baseline** (`ARCHITECTURE_BASELINE_V1.md`) | Actualizada: §4 (estado de ADR y validez de los cambios de estado), §5 (A-02 cerrada, A-05 habilitada) y §7 (F-04 y F-07 cumplidos; declaración de freeze revisada). |
| **Resto de ADR** | ADR-001, 002, 003, 005 y 007 pasan de "congeladas por falta de origen" a **debatibles**; su cierre sigue exigiendo el inventario. ADR-004 no cambia: nunca dependió de Nokai. Ningún otro ADR se edita. |
| **Plan de migración** | Se habilita la fase de **inventario** (no de copia). La secuencia oficial `types → ports → …` no se altera. Ninguna migración se autoriza hasta publicar el inventario y cerrar ADR-001/003/005 en lo que corresponda a cada nivel. |

---

## 7. Riesgos residuales

| Riesgo | Severidad | Mitigación adoptada |
| --- | --- | --- |
| El acceso no se concede en plazo | Alta | Fallback automático a la alternativa B, sin reabrir la ADR |
| Copiar acoplamientos por tener el origen a mano | Alta | Filtro de admisión obligatorio en el inventario, previo a cualquier copia |
| Nokai evoluciona durante la migración | Media | Congelación acotada al área del lote en curso, no a todo el repositorio |
| Deriva a "migración por copia" sin criterio | Media | Regla: inventario escrito y publicado antes de mover un solo símbolo |
| Confundir acceso con autorización de migrar | Media | La ADR declara expresamente que no autoriza migración de código |
| Exposición de material propietario | Baja | Acceso de sólo lectura, sin escritura ni redistribución |

---

## 8. Acciones habilitadas por esta decisión

1. Solicitar y verificar la ruta de acceso de sólo lectura a Nokai (una verificación
   registrada es requisito de cumplimiento de esta ADR).
2. Producir el **inventario de origen** por dominio, con marca de acoplamiento por
   símbolo (React / Supabase / UI / API / puro).
3. Abrir el debate formal de **ADR-001** (existencia de `@pelayo2010/contracts`) apoyado
   en al menos una frontera real documentada.
4. Abrir en paralelo el debate de **ADR-004** (taxonomía de errores), que no dependía
   del origen.
5. Preparar los datos de entrada de **ADR-002**, **ADR-003**, **ADR-005** y **ADR-007**.
6. Reabrir `MIGRATION_TYPES_REPORT.md` cuando el inventario permita un resultado
   distinto de "sin migración".

No habilitado: mover, copiar o crear código en `core/packages/**`.

---

## Anexo A — Gobernanza mínima constituida (Paso 0)

Requisito previo de `ARCHITECTURE_BASELINE_V1.md` §4 regla 5 y del hallazgo A-02.

1. **Rol decisor:** *Propietario de la arquitectura de ConfÍA Core*, único firmante
   de cambios de estado de ADR.
2. **Quórum:** decisión unipersonal del rol decisor, con el análisis escrito y las
   alternativas descartadas justificadas expresamente.
3. **Procedimiento de aceptación:** (a) informe `ADR_DECISION_REPORT_<ID>.md`;
   (b) actualización de la cabecera del ADR con estado, fecha, responsable y
   alternativa; (c) registro en `ADR_INDEX.md` §6; (d) actualización de la baseline
   sólo si la decisión la afecta.
4. **Inmutabilidad:** un ADR aceptado no se edita; se sustituye por otro que lo cite.
5. **Disparadores de ADR nueva:** creación o eliminación de paquete; cambio en el
   grafo de dependencias; introducción de dependencia externa; cambio de forma de un
   contrato público; cambio de política de versionado o publicación.
6. **Pendiente:** plantilla `adr/TEMPLATE.md` (B-03) y asignación de dueño a D-05.