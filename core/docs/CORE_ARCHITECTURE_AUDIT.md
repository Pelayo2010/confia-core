# CORE_ARCHITECTURE_AUDIT.md — Auditoría de la arquitectura documental de ConfÍA Core

> **Rango normativo:** Diagnóstico (no normativo) · **Estado:** Vigente como histórico; varios hallazgos ya cerrados — ver `ARCHITECTURE_BASELINE_V1.md` §5 · **Registro:** `DOCUMENT_REGISTRY.md`

Auditoría **exclusivamente documental**. No se ha modificado ningún documento
existente, ningún paquete, ningún import ni una sola línea de código. No se
resuelve ni se cierra ninguna ADR.

**Alcance auditado**

- `core/CORE_BOOTSTRAP_PLAN.md`
- `core/docs/CORE_PACKAGE_ARCHITECTURE.md`
- `core/docs/ADR_INDEX.md`
- `core/docs/adr/ADR-001…ADR-007`
- Contexto de apoyo (sólo lectura): `core/docs/MIGRATION_TYPES_REPORT.md`,
  `core/docs/README.md`, manifiestos de `core/packages/*`

**Fecha:** 2026-07-27 · **Versión del informe:** 1.0

---

# Resumen ejecutivo

## Valoración global

La arquitectura documental de ConfÍA Core es **sólida en diseño conceptual y
débil en gobernanza y trazabilidad**. `CORE_PACKAGE_ARCHITECTURE.md` es un
documento maduro: vocabulario cerrado, grafo explícito, matriz de dependencias y
prohibiciones sin ambigüedad. El registro ADR es correcto en forma y
deliberadamente no resolutivo, como se pidió.

El problema no es la calidad de cada documento por separado, sino que
**`CORE_BOOTSTRAP_PLAN.md` no se actualizó tras la creación de `@pelayo2010/types` y
de la arquitectura de paquetes**, quedando dos fuentes de verdad que se
contradicen en tres puntos verificables (inventario de paquetes, dirección de
dependencias y orden de migración). Además, **la gobernanza está enunciada pero
no constituida**: hay reglas de proceso sin actor que las ejecute.

## Nivel de madurez

**Nivel 2 de 5 — "Documentado, no gobernado".**

```text
1 Ad hoc          ─ sin documentación                        [superado]
2 Documentado     ─ arquitectura escrita, decisiones abiertas [ACTUAL]
3 Gobernado       ─ roles, normatividad y proceso vigentes
4 Verificado      ─ reglas comprobadas automáticamente en CI
5 Estable         ─ Architecture Freeze v1 y migración en curso
```

Para pasar a nivel 3 basta trabajo documental. Para el nivel 4 hace falta
tooling. Para el nivel 5 hace falta desbloquear ADR-006.

## Principales fortalezas

1. **Vocabulario cerrado antes que decisiones.** Distinguir tipo / modelo / DTO /
   contrato / puerto elimina la mayor fuente de discusión circular.
2. **Grafo acíclico explícito** con hoja de dependencia cero (`types`) y hoja
   terminal (`adapters`), respaldado por matriz y por prohibiciones numeradas.
3. **Disciplina de parada.** La migración de `types` se detuvo en lugar de
   inventar tipos: la regla "paquete vacío es un estado legítimo" se ha respetado.
4. **ADRs no resueltas de forma deliberada**, con criterios de decisión escritos:
   evita decisiones tomadas por inercia de implementación.
5. **Migración por copia y verificación en tres fases**, con informe obligatorio
   por ámbito y regla de cierre "mismo código, mismos tests, mismo comportamiento".

## Principales riesgos

1. **Doble fuente de verdad normativa** entre bootstrap y arquitectura (Crítico).
2. **Bloqueo externo total en ADR-006**: sin acceso a Nokai, ninguna migración de
   dominio puede empezar y cinco ADRs carecen de datos (Crítico).
3. **Gobernanza sin actor**: nadie definido como responsable de aceptar una ADR (Alto).
4. **Trazabilidad rota entre D-01…D-07 y ADR-001…ADR-007** (Alto).
5. **Premisa no verificada**: "el Core ya está extraído, desacoplado y validado"
   se afirma sin evidencia accesible desde este repositorio (Alto).

---

# Hallazgos

## Crítico

### C-01 — Contradicción en el orden de migración: `ports` primero vs `types` primero

- **Descripción:** `CORE_BOOTSTRAP_PLAN.md` §8 fija el orden de migración
  empezando por `ports` ("contratos primero: fijan la frontera") y no menciona
  `types` en ninguna posición. `CORE_PACKAGE_ARCHITECTURE.md` §5 fija un orden
  distinto que empieza por `types`, sitúa `contracts` en el nivel 2 y `ports` en
  el 3. Ambos textos son normativos y se contradicen directamente.
- **Documentos afectados:** `CORE_BOOTSTRAP_PLAN.md` §8; `CORE_PACKAGE_ARCHITECTURE.md` §5.
- **Impacto:** la primera migración real no tiene un punto de partida único. Un
  ejecutor que siga el bootstrap migrará `ports` sobre un `types` inexistente,
  violando la regla de "migración por hojas".
- **Recomendación (no implementada):** declarar explícitamente cuál de los dos
  documentos es normativo en materia de orden y marcar el otro como histórico.

### C-02 — `@pelayo2010/types` no existe en el inventario del bootstrap

- **Descripción:** el bootstrap enumera 17 paquetes en §1 y §2. El repositorio
  contiene 18: `types` fue creado en la migración posterior y nunca se incorporó
  al inventario ni a la tabla de capas.
- **Documentos afectados:** `CORE_BOOTSTRAP_PLAN.md` §1, §2; `MIGRATION_TYPES_REPORT.md`.
- **Impacto:** el paquete raíz de todo el grafo es invisible en el documento que
  define la estructura física. Cualquier auditoría o script que use el bootstrap
  como fuente lo omitirá.
- **Recomendación:** decidir si el bootstrap se congela como documento de sprint
  (informativo) o se mantiene sincronizado; no ambas cosas.

### C-03 — ADR-006 bloquea el 100 % del programa sin ruta alternativa documentada

- **Descripción:** ADR-006 se declara "bloqueante externo" y bloquea a ADR-001,
  002, 003, 005 y 007. `MIGRATION_TYPES_REPORT.md` confirma empíricamente que no
  hay origen alcanzable. No existe ningún plan de contingencia documentado si el
  acceso no se concede.
- **Documentos afectados:** `ADR-006`, `ADR_INDEX.md` §3-§4, `MIGRATION_TYPES_REPORT.md`.
- **Impacto:** el programa entero está en espera de un evento externo sin fecha
  ni responsable. Es el único cuello de botella real del proyecto.
- **Recomendación:** asignar dueño y fecha límite a ADR-006, y documentar el
  camino degradado (alternativa C de esa ADR) como escenario, sin adoptarlo.

## Alto

### A-01 — Dirección de dependencias invertida entre bootstrap y arquitectura

- **Descripción:** el bootstrap §2 escribe la cadena
  `adapters → ports → capacidades → identidad → infra → núcleo`, lo que leído
  como "depende de" sitúa `ports` dependiendo de las capacidades y del núcleo.
  `CORE_PACKAGE_ARCHITECTURE.md` §3 establece lo contrario: `ports` sólo depende
  de `types` y `contracts`, y son las capacidades las que importan `ports`.
- **Documentos afectados:** `CORE_BOOTSTRAP_PLAN.md` §2; `CORE_PACKAGE_ARCHITECTURE.md` §3.
- **Impacto:** si se aplicase la lectura del bootstrap, `ports` importaría
  dominio y el grafo se volvería cíclico de inmediato. Es la contradicción
  técnicamente más peligrosa del corpus.
- **Recomendación:** unificar la notación de flechas en un solo documento
  normativo y prohibir expresar dependencias en prosa sin leyenda.

### A-02 — Gobernanza sin actores: no está definido quién decide

- **Descripción:** `ADR_INDEX.md` §5 exige que una ADR pase a `Aceptado` "con
  fecha y responsable", pero ningún documento define roles, propietario de la
  arquitectura, quórum ni procedimiento de aceptación. El requisito de la
  auditoría "quién puede modificar la arquitectura" no está cubierto en ninguna
  parte del corpus.
- **Documentos afectados:** `ADR_INDEX.md` §5; corpus completo (omisión).
- **Impacto:** las ADRs no pueden salir del estado `Propuesto` por vía
  procedimental. La gobernanza es inejecutable tal como está escrita.
- **Recomendación:** definir rol de arquitecto responsable y regla de aceptación
  antes de declarar cualquier freeze.

### A-03 — No está definido qué documentos son normativos y cuáles informativos

- **Descripción:** ninguno de los cuatro documentos declara su propia
  normatividad. `CORE_BOOTSTRAP_PLAN.md` se autodescribe como documento de
  sprint ("este sprint crea sólo el contenedor") pero contiene reglas de
  versionado, publicación y migración redactadas en imperativo, que
  `CORE_PACKAGE_ARCHITECTURE.md` y ADR-007 tratan como abiertas.
- **Documentos afectados:** los cuatro.
- **Impacto:** causa raíz de C-01, C-02 y A-01. Sin jerarquía documental, toda
  contradicción es irresoluble por lectura.
- **Recomendación:** establecer jerarquía explícita (ADR aceptada > arquitectura >
  bootstrap > informes de migración) y una cabecera de estado en cada documento.

### A-04 — Trazabilidad rota entre decisiones abiertas D-xx y ADRs

- **Descripción:** `CORE_PACKAGE_ARCHITECTURE.md` §8 lista D-01…D-07.
  `ADR_INDEX.md` mapea D-01→ADR-001, D-02→ADR-002, D-03→ADR-003, D-04→ADR-004,
  D-06→ADR-006, D-07→ADR-007, pero **ADR-005 no corresponde a D-05**: ADR-005
  trata el alcance de `types` (§7) mientras que D-05 (`vision` como capacidad o
  vertical) queda deliberadamente fuera del registro. La coincidencia numérica
  induce a error.
- **Documentos afectados:** `CORE_PACKAGE_ARCHITECTURE.md` §8; `ADR_INDEX.md` §1.
- **Impacto:** riesgo alto de que D-05 se dé por cubierta por ADR-005 y quede
  huérfana de forma permanente.
- **Recomendación:** renumerar o renombrar para romper la falsa correspondencia,
  y asignar dueño explícito a D-05 sin resolverla.

### A-05 — Premisa fundacional no verificable desde este repositorio

- **Descripción:** el bootstrap §7 afirma que "el Core ya está extraído,
  desacoplado, documentado y validado en Nokai" y que la migración es traslado
  literal. `MIGRATION_TYPES_REPORT.md` demuestra que ese origen no es alcanzable
  y que aquí no existe ningún tipo de dominio.
- **Documentos afectados:** `CORE_BOOTSTRAP_PLAN.md` §7; `MIGRATION_TYPES_REPORT.md`; `ADR-006`.
- **Impacto:** todo el plan de migración descansa sobre una afirmación no
  verificada. Si el grado de desacoplamiento real es menor, el "traslado literal"
  es inviable y el plan cambia de naturaleza.
- **Recomendación:** convertir la verificación del grado de desacoplamiento en
  criterio de entrada de ADR-006.

## Medio

### M-01 — El diagrama §3 y la matriz §3 no dicen exactamente lo mismo

- **Descripción:** el diagrama ASCII sitúa `config`, `contracts`, `kernel` y
  `ports` como hermanos que dependen sólo de `types`. La matriz inmediatamente
  posterior permite `kernel`/`config`/`runtime → contracts` y `→ ports`, relación
  que el diagrama no representa. §5 añade una tercera ordenación interna
  (`config → kernel → runtime`) que el diagrama tampoco muestra.
- **Documentos afectados:** `CORE_PACKAGE_ARCHITECTURE.md` §3, §5.
- **Impacto:** ambigüedad al derivar los `project references` de `tsconfig`.
- **Recomendación:** designar la matriz como fuente única y degradar el diagrama
  a apoyo visual.

### M-02 — La matriz autoriza dependencias intra-dominio que ADR-003 no ha decidido

- **Descripción:** la fila "dominio y capacidades" permite `dominio → dominio`
  con la nota "✓ (acíclico)". ADR-003 existe precisamente porque no está resuelto
  cómo evitar el ciclo entre `identity`, `session` y `relationship-authorization`.
- **Documentos afectados:** `CORE_PACKAGE_ARCHITECTURE.md` §3; `ADR-003`.
- **Impacto:** una regla vigente concede hoy lo que una ADR abierta debate; una
  migración podría crear el ciclo amparándose en la matriz.
- **Recomendación:** marcar esa celda como condicionada a ADR-003 sin cambiar la
  decisión.

### M-03 — Divergencia menor en el orden de infraestructura

- **Descripción:** bootstrap §8 ordena `event-bus → observability → metrics`;
  arquitectura §5 ordena `event-bus → metrics → observability`.
- **Documentos afectados:** `CORE_BOOTSTRAP_PLAN.md` §8; `CORE_PACKAGE_ARCHITECTURE.md` §5.
- **Impacto:** bajo en lo técnico, pero es otro síntoma de A-03.
- **Recomendación:** resolver junto con C-01.

### M-04 — Versionado y publicación decididos en el bootstrap y reabiertos en ADR-007

- **Descripción:** bootstrap §4 y §5 fijan SemVer independiente, arranque en
  `0.0.0`, canal `next` y pipeline de publicación como hechos. ADR-007 trata esas
  mismas cuestiones como abiertas. Existe además un directorio `.changeset`
  configurado que materializa la opción del bootstrap.
- **Documentos afectados:** `CORE_BOOTSTRAP_PLAN.md` §4-§5; `ADR-007`.
- **Impacto:** una decisión abierta ya está parcialmente implementada en
  configuración, sesgando su resolución.
- **Recomendación:** documentar en ADR-007 que existe una implementación previa
  no ratificada, sin retirarla ni ratificarla.

### M-05 — Regla de importación 7 ambigua respecto a la app anfitriona

- **Descripción:** la prohibición 7 de §3 —"importar desde la app anfitriona
  (`src/`) hacia `core/`… y viceversa salvo por el entrypoint público"— usa
  puntos suspensivos y una excepción sin delimitar. En el repositorio actual la
  app sí presenta contenido relativo al Core.
- **Documentos afectados:** `CORE_PACKAGE_ARCHITECTURE.md` §3.
- **Impacto:** la regla no es verificable ni automatizable en su forma actual.
- **Recomendación:** reescribir como dos reglas separadas y verificables.

### M-06 — No hay criterio explícito de "cuándo es obligatorio crear una ADR"

- **Descripción:** `ADR_INDEX.md` §5.1 dice que "toda decisión arquitectónica
  nueva" entra como ADR, pero no define qué cuenta como decisión arquitectónica.
  La propia exclusión de D-05 del registro demuestra que el criterio es
  interpretable.
- **Documentos afectados:** `ADR_INDEX.md` §5; `CORE_PACKAGE_ARCHITECTURE.md` §8.
- **Impacto:** decisiones relevantes pueden quedar fuera del registro.
- **Recomendación:** enumerar disparadores objetivos (nuevo paquete, nueva
  dependencia externa, cambio de grafo, cambio de superficie pública, cambio de
  versionado).

## Bajo

### B-01 — Evolución documental no prevista
No existe versionado, historial ni política de revisión de los documentos de
arquitectura. `CORE_PACKAGE_ARCHITECTURE.md` fija una revisión condicional
("tras tres migraciones") sin mecanismo que la dispare.
*Recomendación:* añadir cabecera de versión y fecha de revisión a cada documento.

### B-02 — `core/docs/README.md` desactualizado
Se describe como "espacio reservado" cuando ya contiene cuatro documentos
normativos o cuasi-normativos y un subdirectorio `adr/`.
*Recomendación:* convertirlo en índice de la documentación del Core.

### B-03 — Plantilla ADR no formalizada
Los siete ADRs comparten estructura, pero no existe `adr/TEMPLATE.md`, por lo que
la uniformidad depende de la copia manual.
*Recomendación:* prever una plantilla cuando se autorice crear nuevos ADRs.

### B-04 — Paquetes sin propósito diferenciado documentado
`metrics` y `observability` comparten la celda "telemetría" en el bootstrap y la
fila resumen de la arquitectura, sin frontera explícita entre ambos. Mismo caso,
en menor grado, entre `kernel` y `runtime`.
*Recomendación:* delimitar responsabilidades antes de migrar el nivel 5.

### B-05 — Prioridad de ADR-005 posiblemente infravalorada
Se clasifica como Media y "sumidero", pero `types` es el nivel 1 del orden de
build: mientras siga abierta, la primera migración carece de destino ratificado.
*Recomendación:* revisar su prioridad al actualizar el índice.

## Observación

- **O-01 —** El registro ADR está correctamente redactado en estado `Propuesto`:
  ningún documento auditado adelanta una resolución. La instrucción de no
  resolver se ha cumplido en todo el corpus.
- **O-02 —** No se detecta **ninguna dependencia circular conceptual** en el
  grafo de `CORE_PACKAGE_ARCHITECTURE.md` §3: `types` no tiene aristas de salida,
  `adapters` no tiene aristas de entrada, y el resto forma niveles estrictamente
  ordenados. El único riesgo de ciclo es el intra-dominio de M-02.
- **O-03 —** No se detectan **dos ADRs tratando el mismo problema**. ADR-005
  solapa parcialmente con 001, 003 y 004, pero por exclusión (delimita lo que las
  otras no absorban), no por duplicación. Es una relación correcta de sumidero.
- **O-04 —** El orden de resolución de `ADR_INDEX.md` §4 es **topológicamente
  válido**: cada ADR aparece después de todas aquellas de las que depende.
- **O-05 —** Los 18 paquetes existentes tienen manifiesto, entrypoint único y
  `exports` cerrado coherente con la regla de no-deep-import.

**Recuento:** 3 críticos · 5 altos · 6 medios · 5 bajos · 5 observaciones.

---

# Matriz de consistencia

| Relación | Valoración | Justificación |
| --- | --- | --- |
| **Bootstrap ↔ Arquitectura** | **Inconsistente** | Tres contradicciones verificables y una de ellas peligrosa: orden de migración `ports`-primero vs `types`-primero (C-01), ausencia de `types` en el inventario de 17 paquetes (C-02) y dirección de dependencias invertida en la cadena de §2 (A-01). Se añade la divergencia menor de M-03. Los documentos coinciden en filosofía (frontera en `ports`, `adapters` como única capa tecnológica, traslado literal) pero no en el detalle operativo, y ambos están redactados en imperativo sin jerarquía declarada. |
| **Arquitectura ↔ ADR** | **Parcialmente consistente** | Fuerte alineación: cada ADR cita su decisión de origen, las dependencias entre ADRs reflejan el grafo real de paquetes y el orden de resolución es topológicamente válido (O-04). Falla en dos puntos: la falsa correspondencia D-05 ↔ ADR-005 (A-04) y la matriz que ya autoriza dependencias intra-dominio que ADR-003 aún debate (M-02). El diagrama y la matriz internos tampoco coinciden del todo (M-01). |
| **ADR ↔ Gobernanza** | **Inconsistente** | El proceso está descrito pero no puede ejecutarse: `ADR_INDEX.md` §5 exige aceptación "con fecha y responsable" sin que exista rol, propietario ni quórum definido en ningún documento (A-02); no hay criterio objetivo de cuándo una decisión exige ADR (M-06), lo que ya produjo la exclusión discrecional de D-05; y no está declarado qué documentos son normativos (A-03), de modo que una ADR aceptada podría convivir con un bootstrap que la contradice sin regla de prevalencia. |
| **Gobernanza ↔ Migración** | **Parcialmente consistente** | Muy bien resuelto en lo procedimental: la regla "duda arquitectónica = parada" se ha aplicado de hecho (migración de `types` detenida, informe emitido), existe informe obligatorio por ámbito, migración en tres fases y regla de cierre por paquete. Falla en lo habilitante: la regla 4 de gobernanza ("ninguna migración sobre un área con ADR en estado Propuesto") combinada con siete ADRs abiertas y el bloqueo de ADR-006 hace que **ninguna migración esté autorizada hoy**, situación que ningún documento reconoce ni gestiona con excepciones (C-03). Además, parte del versionado ya está implementado en `.changeset` pese a estar abierto en ADR-007 (M-04). |

---

# Checklist de preparación para iniciar la migración de código

| # | Punto a evaluar | Valoración | Justificación |
| --- | --- | --- | --- |
| 1 | Arquitectura de paquetes definida | **Sí** | `CORE_PACKAGE_ARCHITECTURE.md` cubre responsabilidades, contenidos permitidos y prohibidos para todos los paquetes. |
| 2 | Vocabulario técnico cerrado | **Sí** | §1 distingue tipo, modelo, DTO, contrato y puerto con dueño natural asignado. |
| 3 | Grafo de dependencias sin ciclos | **Parcialmente** | El grafo global es acíclico (O-02), pero la celda dominio→dominio queda condicionada a ADR-003 (M-02). |
| 4 | Reglas de importación realizables | **Parcialmente** | Seis de las siete prohibiciones son objetivas y verificables; la séptima es ambigua (M-05). Ninguna está automatizada en CI. |
| 5 | Orden de build único y acordado | **No** | Dos órdenes normativos en conflicto (C-01, M-03). |
| 6 | Inventario de paquetes correcto | **No** | El bootstrap omite `@pelayo2010/types`, raíz del grafo (C-02). |
| 7 | Origen de la migración accesible | **No** | Sin acceso a Nokai; confirmado empíricamente en el informe de `types` (C-03, A-05). |
| 8 | Inventario de tipos y modelos de dominio | **No** | Imposible de producir sin resolver ADR-006. |
| 9 | Decisiones arquitectónicas cerradas | **No** | Las siete ADRs están en estado `Propuesto`; ninguna es implementable. |
| 10 | Trazabilidad decisión ↔ ADR | **Parcialmente** | Seis de siete decisiones mapeadas; D-05 huérfana con riesgo de confusión numérica (A-04). |
| 11 | Roles y propiedad de la arquitectura | **No** | No definidos en ningún documento (A-02). |
| 12 | Jerarquía normativa de documentos | **No** | No declarada (A-03); causa raíz de las contradicciones. |
| 13 | Criterio de creación obligatoria de ADR | **Parcialmente** | Enunciado genérico sin disparadores objetivos (M-06). |
| 14 | Proceso de migración definido | **Sí** | Tres fases, informe por ámbito, regla de cierre y ocho reglas de migración. |
| 15 | Estrategia de versionado ratificada | **No** | Abierta en ADR-007 y ya parcialmente implementada sin ratificar (M-04). |
| 16 | Política de evolución documental | **No** | Sin versionado, historial ni disparador de revisión (B-01). |
| 17 | Verificación automatizada de las reglas | **No** | No existe comprobación en CI de ciclos, deep imports ni dependencias prohibidas. |
| 18 | Infraestructura técnica del monorepo | **Sí** | 18 paquetes con manifiesto, entrypoint único, project references, lint, test y build operativos. |

**Resultado:** 4 "Sí" · 5 "Parcialmente" · 9 "No".

---

# Conclusión

**ConfÍA Core NO puede declararse candidata a Architecture Freeze v1 en este
momento.**

La arquitectura conceptual está lo bastante madura para congelarse; lo que lo
impide es el estado del corpus documental y un bloqueo externo.

## Bloqueos que impiden el freeze

| Bloqueo | Naturaleza | ¿Resoluble documentalmente? |
| --- | --- | --- |
| C-01 Orden de migración contradictorio | Documental | Sí |
| C-02 `types` ausente del inventario | Documental | Sí |
| A-01 Dirección de dependencias invertida | Documental | Sí |
| A-03 Jerarquía normativa no declarada | Documental | Sí |
| A-02 Gobernanza sin actores | Organizativa | Sí, con decisión de negocio |
| A-04 Trazabilidad D-xx ↔ ADR | Documental | Sí |
| C-03 / A-05 Acceso al origen (Nokai) | **Externa** | **No** |

Seis de los siete bloqueos se resuelven sin tocar una sola línea de código. El
séptimo, ADR-006, es el único cuello de botella real y no depende de este
repositorio.

## Ruta propuesta hacia el freeze (no implementada)

```text
Freeze v0.9  "Arquitectura estabilizada"
   ├─ resolver C-01, C-02, A-01, A-03, A-04  (documental)
   └─ constituir gobernanza: A-02, M-06

Freeze v1.0  "Architecture Freeze"
   ├─ ADR-006 desbloqueada y con inventario de origen
   ├─ ADR-001, 003, 004, 005 aceptadas
   └─ orden de build único y verificado en CI
```

Mientras tanto, la regla vigente de gobernanza —no migrar sobre un área con ADR
en estado `Propuesto`— se mantiene aplicable y **ninguna migración de código está
autorizada**. Esa situación es correcta y deliberada, no un fallo del proceso.

## Decisiones arquitectónicas adicionales detectadas y NO resueltas

Conforme a la regla "duda arquitectónica = parada", se registran sin resolver y
sin convertirse en ADR (crear ADRs quedaba fuera del alcance de esta auditoría):

| Ref | Cuestión abierta detectada en la auditoría |
| --- | --- |
| AUD-01 | ¿Cuál es la jerarquía normativa entre bootstrap, arquitectura, ADR e informes de migración? |
| AUD-02 | ¿`CORE_BOOTSTRAP_PLAN.md` se congela como documento histórico de sprint o se mantiene vivo? |
| AUD-03 | ¿Quién es el propietario de la arquitectura y cómo se acepta formalmente una ADR? |
| AUD-04 | ¿Dónde está la frontera exacta entre `metrics` y `observability`, y entre `kernel` y `runtime`? |
| AUD-05 | ¿Las reglas de dependencia se verificarán automáticamente en CI o sólo por revisión humana? |
| AUD-06 | ¿Qué ocurre con D-05 (`vision`) si nadie la asume, al no estar en el registro ADR? |
| AUD-07 | ¿Existe plan de contingencia si el acceso a Nokai (ADR-006) no se concede? |

Ninguna de estas cuestiones se decide en este informe.
