# ADR_RESOLUTION_PLAN.md — Plan formal de resolución de ADR de ConfÍA Core

> **Rango normativo:** Normativo de proceso · **Estado:** Vigente; su objeto (resolver las 7 ADR) está completado · **Registro:** `DOCUMENT_REGISTRY.md`

- **Estado del documento:** Normativo de proceso (no resuelve ni cambia ningún ADR)
- **Versión:** 1.0 · **Fecha:** 2026-07-27
- **Base:** `ADR_INDEX.md`, `ARCHITECTURE_BASELINE_V1.md`, `CORE_PACKAGE_ARCHITECTURE.md`,
  `CORE_ARCHITECTURE_AUDIT.md`, `CORE_BOOTSTRAP_PLAN.md`, `MIGRATION_TYPES_REPORT.md`
- **Alcance:** preparar el proceso de decisión. Los 7 ADR siguen en `Propuesto`.

---

## 1. Resumen ejecutivo

ConfÍA Core **sí puede comenzar la resolución formal de ADR**, pero no por el ADR
de mayor prioridad técnica. El impedimento no es técnico sino de gobernanza: el
hallazgo A-02 de la auditoría constata que no existe rol, propietario ni quórum
para aceptar un ADR, y `ARCHITECTURE_BASELINE_V1.md` §4.5 establece que mientras
ese procedimiento no exista **ningún ADR puede cambiar de estado**.

Por tanto la fase de gobernanza activa se abre en dos pasos:

1. **Paso 0 (habilitante, no es un ADR):** constituir la gobernanza — arquitecto
   responsable, quórum, plantilla de ADR y disparadores. Sin esto, cualquier
   "aceptación" es nula.
2. **Paso 1 (primer ADR a decisión):** **ADR-006 — Acceso al origen (Nokai)**.
   Es la única ADR sin dependencias de entrada y la que desbloquea más
   decisiones posteriores (5: ADR-001, 002, 003, 005, 007).

Respuestas expresas a las cuatro preguntas del encargo:

| Pregunta | Respuesta |
| --- | --- |
| ¿Puede empezar la resolución formal de ADR? | Sí, condicionada al Paso 0 de gobernanza (A-02). Sin él, los cambios de estado son inválidos. |
| Primer ADR a llevar a decisión | **ADR-006** (acceso a Nokai). Su decisión es organizativa, no requiere datos previos. |
| ADR que desbloquea más decisiones | **ADR-006** (desbloquea 5). En segundo lugar **ADR-001**, que condiciona a 002, 004, 005 y 007. |
| ADR bloqueado hasta disponer del Core validado de Nokai | **ADR-003** (modelos de dominio compartidos) es el más estrictamente bloqueado; también dependen del origen ADR-001, ADR-002 y ADR-005. |

Matiz importante: ADR-006 puede **decidirse** sin Nokai (es una decisión sobre
cómo obtener acceso), pero sus **efectos** —el inventario real— llegan después.
ADR-004 es la única ADR de contenido técnico resoluble hoy sin origen.

---

## 2. Análisis de dependencias y orden definitivo

### 2.1 Grafo vigente (sin alteración respecto a `ADR_INDEX.md` §2)

```text
ADR-006 ──► ADR-001, ADR-002, ADR-003, ADR-005, ADR-007
ADR-001 ──► ADR-002, ADR-004, ADR-005, ADR-007
ADR-002 ──► ADR-004
ADR-003 ──► ADR-005, ADR-007
ADR-004 ──► ADR-005
```

- Sin dependencias de entrada: **ADR-006**.
- Sumidero (última en cerrarse): **ADR-005**.
- Grafo acíclico verificado: no hay ciclos entre ADR.

### 2.2 Resolubles de inmediato vs dependientes

| Clase | ADR | Motivo |
| --- | --- | --- |
| Resoluble ya (decisión organizativa) | ADR-006 | No depende de nada; es una decisión de permisos y modalidad de acceso. |
| Resoluble ya con reservas (decisión técnica sin origen) | ADR-004 | La taxonomía de errores puede diseñarse sin inventario; conviene alinear su cierre con 001 y 002. |
| Dependiente de datos de origen | ADR-001, ADR-002, ADR-003 | Requieren el inventario real que sólo existe tras ADR-006. |
| Dependiente de otras ADR | ADR-005, ADR-007 | ADR-005 exige 001, 003 y 004 cerradas; ADR-007 exige 001 y 003 y una publicación real prevista. |

### 2.3 Orden definitivo de resolución

```text
0. [Paso habilitante] Constitución de gobernanza (A-02, B-03, M-06)  <- no es ADR
1. ADR-006  Acceso al origen (Nokai)
2. ADR-004  Taxonomía de errores        <- puede solaparse con 1
3. ADR-001  ¿Existe @pelayo2010/contracts?
4. ADR-002  Validación runtime
5. ADR-003  Modelos de dominio compartidos
6. ADR-005  Alcance definitivo de @pelayo2010/types
7. ADR-007  Estrategia de versionado
```

Única divergencia respecto a `ADR_INDEX.md` §4: se adelanta **ADR-004** a la
posición 2 por ser resoluble sin origen, aprovechando el tiempo de espera de
ADR-006. Es secuenciación oportunista, no cambio de dependencias: el grafo no se
altera y ADR-004 no puede **cerrarse** antes que ADR-001/002 si su contenido
resulta acoplado a la frontera de contratos.

---

## 3. Evaluación individual de cada ADR

### ADR-006 — Acceso al origen real (Nokai)

| Dimensión | Valoración |
| --- | --- |
| Estado actual | Propuesto (bloqueante externo) |
| Dependencias | Ninguna de entrada. Bloquea a 001, 002, 003, 005, 007 |
| Riesgo | **Crítico** — bloqueo indefinido de todo el programa |
| Impacto | Total: todos los paquetes, todos los niveles de migración |
| Coste de revertir | **Bajo** — cambiar de modalidad de acceso no genera deuda si aún no se migró código |
| Urgencia | **Máxima** |
| Consecuencias de posponerlo | El Core queda como monorepo de 18 paquetes vacíos; el corpus documental envejece sin contrastarse con la realidad |

### ADR-001 — ¿Se crea `@pelayo2010/contracts`?

| Dimensión | Valoración |
| --- | --- |
| Estado actual | Propuesto |
| Dependencias | ADR-006 (datos). Relacionada con ADR-002. Condiciona 004, 005, 007 |
| Riesgo | **Alto** — define la frontera de datos del Core |
| Impacto | Grafo de dependencias, nivel 2 de la secuencia, cadencia de versionado |
| Coste de revertir | **Alto** — extraer contratos a posteriori implica breaking changes de imports en todos los consumidores |
| Urgencia | Alta (inmediatamente tras ADR-006) |
| Consecuencias de posponerlo | Los DTOs se colocan "provisionalmente" en `ports` o en los dominios y lo provisional se consolida |

### ADR-003 — Modelos de dominio compartidos

| Dimensión | Valoración |
| --- | --- |
| Estado actual | Propuesto |
| Dependencias | ADR-006. Condiciona ADR-005 y ADR-007 |
| Riesgo | **Alto** — riesgo real de ciclos entre dominios de identidad |
| Impacto | Nivel 6 completo (identity, authentication, authorization, relationship-authorization, session) |
| Coste de revertir | **Muy alto** — deshacer un ciclo entre dominios ya migrados obliga a re-partir paquetes |
| Urgencia | Alta |
| Consecuencias de posponerlo | La celda "dominio → dominio" de la matriz §3 sigue suspendida (M-02) y el nivel 6 permanece congelado |

### ADR-002 — Validación runtime

| Dimensión | Valoración |
| --- | --- |
| Estado actual | Propuesto |
| Dependencias | ADR-006 (datos), ADR-001 (hogar del validador). Condiciona ADR-004 |
| Riesgo | **Medio** — introduce dependencia externa en paquetes de frontera |
| Impacto | Toda entrada de datos externa; peso de bundle de los paquetes de frontera |
| Coste de revertir | **Medio** — retirar un validador ya extendido obliga a reescribir cada punto de entrada |
| Urgencia | Media (antes de migrar cualquier entrada externa) |
| Consecuencias de posponerlo | Validaciones ad hoc dispersas y duplicadas en adaptadores |

### ADR-004 — Taxonomía de errores del Core

| Dimensión | Valoración |
| --- | --- |
| Estado actual | Propuesto |
| Dependencias | ADR-001 y ADR-002 (alineación, no bloqueo). **No depende de Nokai** |
| Riesgo | **Medio** — afecta a la firma de todos los puertos |
| Impacto | Todos los paquetes que declaran puertos o fronteras |
| Coste de revertir | **Alto** — cambiar la forma del error rompe la firma pública de cada puerto |
| Urgencia | Media, pero es la única aprovechable durante el bloqueo |
| Consecuencias de posponerlo | Cada puerto migrado inventa su contrato de error; homogeneizar después es breaking |

### ADR-005 — Alcance definitivo de `@pelayo2010/types`

| Dimensión | Valoración |
| --- | --- |
| Estado actual | Propuesto |
| Dependencias | ADR-001, ADR-003, ADR-004 (y ADR-006 por transitividad). Sumidero |
| Riesgo | **Medio-alto** — `types` es el nivel 1; todo se construye encima (B-05) |
| Impacto | Nivel 1 y, por propagación, todos los niveles superiores |
| Coste de revertir | **Muy alto** — redefinir el paquete raíz propaga cambios a los 17 restantes |
| Urgencia | Media formalmente; **infravalorada** según B-05 |
| Consecuencias de posponerlo | El nivel 1 no puede migrarse; el programa permanece detenido en la salida |

### ADR-007 — Estrategia de versionado

| Dimensión | Valoración |
| --- | --- |
| Estado actual | Propuesto |
| Dependencias | ADR-001, ADR-003, ADR-006 (informativa) |
| Riesgo | **Bajo** hasta la primera publicación; alto inmediatamente después |
| Impacto | `.changeset`, CI de publicación, consumidores externos |
| Coste de revertir | **Bajo antes** de publicar; **muy alto después** (historial inmutable) |
| Urgencia | Baja ahora; **crítica** antes del primer `publish` |
| Consecuencias de posponerlo | Ninguna mientras no se publique; si se publica sin decidir, el versionado queda fijado de facto (M-04) |

---

## 4. Clasificación

| Categoría | ADR |
| --- | --- |
| **Debe resolverse antes de cualquier migración** | ADR-006, ADR-001, ADR-003, ADR-005 |
| **Puede resolverse durante la migración** | ADR-002, ADR-004 |
| **Puede resolverse después de la migración** | ADR-007 (obligatorio antes de la primera publicación) |
| **Bloqueado por dependencias externas (Nokai)** | ADR-001, ADR-002, ADR-003, ADR-005 (bloqueo de cierre, no de debate) |

Matiz de la última fila: ADR-006 no está bloqueado por Nokai, **es** la decisión
sobre Nokai. ADR-004 es la única de contenido técnico libre de ese bloqueo.

---

## 5. Matriz completa de ADR

| ADR | Dependencias | Prioridad | Riesgo | Estado recomendado |
| --- | --- | --- | --- | --- |
| ADR-006 | — | Crítica | Crítico | **Llevar a decisión ya** (Fase A) |
| ADR-004 | 001, 002 (alineación) | Media | Medio | **Abrir debate ya**, cerrar en Fase B |
| ADR-001 | 006 | Alta | Alto | Mantener `Propuesto` hasta cerrar 006 (Fase B) |
| ADR-002 | 006, 001 | Media | Medio | Mantener `Propuesto` (Fase B) |
| ADR-003 | 006 | Alta | Alto | Mantener `Propuesto` (Fase B) |
| ADR-005 | 001, 003, 004 (+006) | Media→Alta (B-05) | Medio-alto | Mantener `Propuesto` (Fase C) |
| ADR-007 | 001, 003 (+006) | Baja | Bajo ahora / Alto tras publicar | Mantener `Propuesto` (Fase C) |

Ningún estado se modifica en este documento: la columna es una **recomendación**.

---

## 6. Roadmap de resolución

### Fase A — Resolución inmediata (no requiere Nokai)

| Elemento | Naturaleza | Salida esperada |
| --- | --- | --- |
| Paso 0 · Constitución de gobernanza | Documento de gobernanza (no ADR) | Rol de arquitecto, quórum, procedimiento de aceptación, plantilla `adr/TEMPLATE.md`, disparadores de ADR (cierra A-02, B-03, M-06) |
| **ADR-006** | ADR a decisión | `Aceptado` con modalidad elegida (A/B/C/D), dueño y fecha límite; o `Rechazado` con alternativa |
| **ADR-004** | ADR a debate abierto | Borrador de taxonomía de errores listo para cierre en Fase B |

Criterio de salida de Fase A: ADR-006 en estado distinto de `Propuesto` y
procedimiento de aceptación publicado. Cubre F-04, F-05 y F-07 del baseline.

### Fase B — Depende de la Fase A (requiere el inventario de origen)

| Orden | ADR | Precondición |
| --- | --- | --- |
| B.1 | **ADR-001** | Inventario de al menos una frontera real con sus DTOs |
| B.2 | **ADR-002** | ADR-001 cerrada (define el hogar del validador) |
| B.3 | **ADR-003** | Inventario de modelos de los 5 dominios de identidad |
| B.4 | **ADR-004** (cierre) | ADR-001 y ADR-002 cerradas |

Criterio de salida de Fase B: 001, 002, 003 y 004 en estado distinto de
`Propuesto`; M-02 cerrada en la matriz §3 de la arquitectura. Cubre F-08 parcial
y F-09.

### Fase C — Etapas posteriores

| Orden | ADR | Precondición | Momento |
| --- | --- | --- | --- |
| C.1 | **ADR-005** | 001, 003 y 004 cerradas | Antes de migrar el nivel 1 (`types`) |
| C.2 | **ADR-007** | 001 y 003 cerradas | Antes del primer `publish` real |

Fuera de las tres fases pero pendiente: **D-05** (`vision` como capacidad del Core
o vertical de producto) sigue sin ADR y sin dueño (A-04). Requiere asignación de
propietario en la Fase A, aunque su resolución sea de producto.

### Vista de secuencia

```text
Fase A  Paso 0 gobernanza  ->  ADR-006  ----+
        ADR-004 (debate)   ----------------+
                                            |
Fase B  ADR-001 -> ADR-002 -> ADR-004 (cierre)
        ADR-003 ---------------------------+
                                            |
Fase C  ADR-005 -> ADR-007
```

---

## 7. Criterios de aceptación

Criterios comunes a todas las ADR (condición necesaria, no suficiente):

1. Procedimiento de aceptación vigente y aplicado (Paso 0).
2. Decisión firmada con fecha y responsable identificable.
3. Alternativas descartadas justificadas expresamente, no por omisión.
4. Impacto declarado sobre el grafo de dependencias y sobre la secuencia §1 del baseline.
5. Ninguna implementación previa a la aceptación (prohibición de decisión de facto).

### ADR-006 — Acceso al origen (Nokai)

- **Evidencias necesarias:** confirmación escrita de propiedad y permisos sobre
  Nokai; política de congelación o sincronización durante la migración;
  viabilidad técnica de la modalidad desde este entorno.
- **Riesgos aceptables:** foto estática que exija refresco (alternativa B);
  latencia administrativa para conceder permisos.
- **Riesgos no aceptables:** reescribir tipos desde cero sin ver el origen
  (alternativa C), que contradice el mandato "Core ya validado"; copiar el origen
  arrastrando acoplamientos a React/Supabase/UI sin filtro.
- **Propuesto → Aceptado:** modalidad elegida, dueño asignado, fecha límite y
  ruta de acceso verificada al menos una vez.
- **Rechazado si:** se confirma que el acceso es imposible en cualquier modalidad;
  entonces el programa se replantea como reescritura y exige una ADR nueva.

### ADR-001 — `@pelayo2010/contracts`

- **Evidencias necesarias:** inventario de al menos una frontera real con sus
  DTOs; respuesta a si existen consumidores del Core fuera del monorepo; si los
  payloads del `event-bus` cruzan proceso; si se exige compatibilidad versionada
  desde el día uno.
- **Riesgos aceptables:** un paquete pequeño y poco poblado durante los primeros niveles.
- **Riesgos no aceptables:** paquete vacío permanente sin dueño semántico; DTOs
  duplicados entre dominios; ciclos por DTOs distribuidos (alternativa D).
- **Propuesto → Aceptado:** alternativa elegida, respaldada por al menos una
  frontera real documentada, y ADR-002 cerrada o decidida en el mismo acto.
- **Rechazado si:** el inventario demuestra que no existe ninguna frontera que
  cruce proceso; se acepta expresamente la alternativa C o D como sustituta.

### ADR-002 — Validación runtime

- **Evidencias necesarias:** inventario de puntos de entrada externos; coste en
  bundle del validador candidato; hogar del validador definido por ADR-001.
- **Riesgos aceptables:** una dependencia externa acotada a los paquetes de frontera.
- **Riesgos no aceptables:** validador en `types` (rompe la regla de cero
  dependencias del nivel 1); validación duplicada en adaptadores y dominios.
- **Propuesto → Aceptado:** librería (o su ausencia) elegida, paquete anfitrión
  fijado y regla explícita de dónde se valida y dónde no.
- **Rechazado si:** todos los datos de entrada proceden de fuentes ya tipadas y
  verificadas; se documenta "sin validación runtime" con condición de reapertura.

### ADR-003 — Modelos de dominio compartidos

- **Evidencias necesarias:** inventario de modelos de los cinco dominios de
  identidad, solapamiento real entre ellos y grafo de referencias cruzadas.
- **Riesgos aceptables:** duplicación controlada si evita un ciclo.
- **Riesgos no aceptables:** cualquier ciclo entre paquetes de dominio; un
  paquete "shared" sin frontera semántica que acabe siendo vertedero.
- **Propuesto → Aceptado:** ubicación decidida y aciclicidad verificada con
  `tsc -b` sobre el grafo propuesto; M-02 cerrada en la matriz §3.
- **Rechazado si:** el inventario muestra solapamiento nulo; se documenta que
  cada dominio es dueño exclusivo de sus modelos.

### ADR-004 — Taxonomía de errores

- **Evidencias necesarias:** catálogo de modos de fallo por capa (puerto,
  adaptador, dominio, frontera externa); decisión de ADR-001 y ADR-002 sobre
  dónde viven los códigos de error de frontera.
- **Riesgos aceptables:** taxonomía inicial incompleta, ampliable de forma aditiva.
- **Riesgos no aceptables:** errores que cambien de forma tras publicar puertos;
  `Error` desnudo en firmas públicas; códigos de error duplicados por paquete.
- **Propuesto → Aceptado:** forma canónica del error definida, paquete anfitrión
  fijado y regla de extensión aditiva declarada.
- **Rechazado si:** se opta por errores nativos sin taxonomía; debe quedar
  escrito, con las consecuencias asumidas sobre la firma de los puertos.

### ADR-005 — Alcance de `@pelayo2010/types`

- **Evidencias necesarias:** ADR-001, ADR-003 y ADR-004 cerradas; inventario de
  tipos candidatos que superen el criterio de independencia (sin React,
  Supabase, UI ni APIs).
- **Riesgos aceptables:** paquete de nivel 1 pequeño durante los primeros niveles.
- **Riesgos no aceptables:** dependencias externas en el nivel 1; `types` como
  cajón de sastre; que `types` siga vacío al iniciar el nivel 3.
- **Propuesto → Aceptado:** una de las cuatro opciones (mantener / fusionar con
  `contracts` / integrar en `ports` / eliminar) elegida, con la lista concreta de
  tipos que albergará y la ratificación o revocación explícita de §7 de la
  arquitectura.
- **Rechazado si:** ninguna de las cuatro opciones resulta viable tras el
  inventario; obliga a reabrir ADR-001 y ADR-003.

### ADR-007 — Estrategia de versionado

- **Evidencias necesarias:** existencia o no de consumidores externos al
  monorepo; frecuencia esperada de cambio por paquete; configuración actual de
  `.changeset`.
- **Riesgos aceptables:** lockstep con versiones "vacías" en paquetes sin cambios.
- **Riesgos no aceptables:** publicar sin política decidida (fija el versionado
  de facto, M-04); versionado independiente sin herramienta que verifique la
  compatibilidad cruzada.
- **Propuesto → Aceptado:** política elegida, coherente con `.changeset`, y
  decidida **antes** del primer `publish`.
- **Rechazado si:** se concluye que el Core nunca se publicará fuera del
  monorepo; se documenta "sin publicación", con reapertura ante el primer
  consumidor externo.

---

## 8. Riesgos globales

| Ref. | Riesgo | Probabilidad | Impacto | Mitigación |
| --- | --- | --- | --- | --- |
| RG-01 | Gobernanza inejecutable: nadie puede aceptar un ADR (A-02) | Alta | Crítico | Paso 0 de la Fase A antes que cualquier ADR |
| RG-02 | Bloqueo indefinido por Nokai; el corpus envejece sin contraste | Alta | Crítico | Fecha límite en ADR-006; ejecutar entretanto el bloque 6.2 del baseline |
| RG-03 | Decisiones de facto: se implementa la alternativa preferida de un ADR abierto | Media | Alto | Regla §4.4 del baseline; revisar cada cambio contra las ADR citadas |
| RG-04 | Parálisis por análisis: más documentación que Core migrado | Media | Alto | Límite temporal por fase; ADR-004 como trabajo útil durante el bloqueo |
| RG-05 | Efecto cascada de ADR-005: al ser nivel 1, un cambio tardío propaga a 17 paquetes | Media | Muy alto | No migrar nada al nivel 1 hasta cerrar ADR-005 (B-05) |
| RG-06 | Publicación accidental que fija el versionado antes de ADR-007 | Baja | Alto | Mantener la publicación restringida hasta cerrar ADR-007 |
| RG-07 | Fronteras no documentadas (`metrics`/`observability`, `kernel`/`runtime`) resueltas de facto al migrar (B-04) | Media | Medio | Documentar la frontera antes de iniciar los niveles 4 y 5 |
| RG-08 | D-05 (`vision`) sin dueño ni ADR: se migra sin decisión (A-04) | Media | Medio | Asignar dueño en Fase A; no iniciar el nivel 7 sin decisión |
| RG-09 | Regla de importación 7 (app anfitriona ↔ Core) no verificable (M-05) | Media | Medio | Reescritura verificable y regla de lint antes del freeze |

---

## 9. Bloqueos externos

### 9.1 Bloqueo principal — Nokai (ADR-006)

Depende de él: el inventario real de tipos, modelos y contratos; el cierre de
ADR-001, ADR-002, ADR-003, ADR-005 y, de forma informativa, ADR-007; la
verificación de la premisa de desacoplamiento (A-05); **toda** migración de
código, incluido el nivel 1; y el cierre de `MIGRATION_TYPES_REPORT.md` con un
resultado distinto de "sin migración".

Para levantarlo se requiere: autorización de acceso con propietario
identificado, modalidad técnica viable desde este entorno y política de
congelación o sincronización mientras dure la migración.

### 9.2 Bloqueo de gobernanza — interno y previo (A-02)

No depende de Nokai y es de resolución inmediata: sin rol de aceptación, quórum
y procedimiento, ningún ADR puede cambiar de estado, ni siquiera ADR-006. En la
práctica es el bloqueo más urgente del programa.

### 9.3 No bloqueado por nada externo

Constitución de gobernanza (A-02), criterio de creación de ADR (M-06), plantilla
(B-03), trazabilidad D-xx ↔ ADR-xxx y dueño de D-05 (A-04), reescritura de la
regla de importación 7 (M-05), frontera `metrics`/`observability` y
`kernel`/`runtime` (B-04), actualización de `core/docs/README.md` (B-02) y el
debate de ADR-004.

---

## 10. Recomendación final

1. **¿Puede ConfÍA Core comenzar la resolución formal de ADR?** Sí, con una
   condición previa inexcusable: ejecutar el Paso 0 de constitución de
   gobernanza. Sin procedimiento de aceptación, cualquier cambio de estado sería
   nulo según §4.5 del baseline.
2. **Primer ADR que debe llevarse a decisión:** **ADR-006** (acceso al origen
   Nokai). Es la única sin dependencias de entrada, la de mayor prioridad y la
   que convierte un bloqueo indefinido en una decisión con dueño y fecha.
3. **ADR que desbloquea el mayor número de decisiones posteriores:** **ADR-006**,
   con 5 ADR dependientes (001, 002, 003, 005, 007). En segundo lugar
   **ADR-001**, que condiciona a 4 (002, 004, 005, 007).
4. **ADR bloqueado hasta disponer del Core validado de Nokai:** **ADR-003**
   (modelos de dominio compartidos), que exige el inventario real de los cinco
   dominios de identidad. Bloqueadas también en su cierre: ADR-001, ADR-002 y
   ADR-005.
5. **Trabajo útil durante el bloqueo:** todo el bloque 6.2 del baseline más el
   debate de ADR-004. El programa está bloqueado para migrar, no para gobernar.

Ningún ADR se aprueba, se rechaza ni cambia de estado en este documento. Los
siete permanecen en `Propuesto`.
