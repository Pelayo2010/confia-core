# Informe de decisión — ADR-001 (`@pelayo2010/contracts`)

> **Rango normativo:** Evidencia de decisión (no normativo por sí mismo; la norma es la ADR) · **Estado:** Vigente · **Registro:** `DOCUMENT_REGISTRY.md`

- **ADR resuelta:** [ADR-001](adr/ADR-001-paquete-contracts.md)
- **Estado resultante:** **Aceptada** — alternativa **E** (diferimiento con reserva normativa)
- **Fecha:** 2026-07-27
- **Responsable:** Propietario de la arquitectura de ConfÍA Core
- **Procedimiento aplicado:** anexo A de `ADR_DECISION_REPORT_ADR-006.md`
- **Naturaleza:** exclusivamente documental. No se ha tocado código, paquetes, Nokai ni PetMindAI.

---

## 1. Selección del ADR

Estado de partida: ADR-004 y ADR-006 `Aceptadas`; ADR-002, ADR-003, ADR-005 y
ADR-007 `Propuestas`.

Aplicando el orden de `ADR_INDEX.md` §4 y `ADR_RESOLUTION_PLAN.md` §2.3 y §6:

| ADR | ¿Elegible hoy? | Motivo |
| --- | --- | --- |
| **ADR-001** | **Sí** | Siguiente en el orden (posición 2/3). Su única dependencia de entrada, ADR-006, está aceptada. Es una decisión sobre **si y cuándo** existe un paquete: decidible sin inventario, porque la ausencia de inventario es en sí misma la evidencia que la resuelve. |
| ADR-002 | No | Precondición B.2: exige el hogar del validador, que sólo existe si existe `contracts`. |
| ADR-003 | No | Precondición B.3: exige el inventario de modelos de los cinco dominios de identidad. |
| ADR-005 | No | Sumidero: exige 001, 003 y 004 cerradas. Faltaba 001 y falta 003. |
| ADR-007 | No | Exige 001 y 003 cerradas y una publicación real prevista. |

Se resuelve **exactamente una**: ADR-001.

---

## 2. Resumen ejecutivo

`@pelayo2010/contracts` es hoy una figura conceptual sin ninguna frontera real que la
justifique. Crearla ahora produciría el paquete vacío permanente que el propio
roadmap declara riesgo no aceptable; no decidir nada dejaría a cada migración
improvisando.

Se adopta el **diferimiento con reserva normativa**: el paquete no se crea, pero
su nombre y su posición en el grafo quedan reservados, se define un **disparador
objetivo de creación** y se **prohíbe** aparcar DTOs de frontera en `types`,
`ports` o los dominios mientras tanto. La decisión cierra ADR-001 sin prejuzgar
ADR-002 y sin necesitar el inventario de origen.

---

## 3. Alternativas consideradas

| ID | Alternativa | Procedencia |
| --- | --- | --- |
| A | Crear `@pelayo2010/contracts` ahora | ADR original |
| B | Diferir hasta la primera frontera real | ADR original |
| C | No crearlo nunca; DTOs en `ports` | ADR original |
| D | DTOs distribuidos por dominio | ADR original |
| E | Diferimiento **con reserva normativa** y disparador objetivo | **Añadida en este análisis** |

---

## 4. Análisis comparativo

| Dimensión | A | B | C | D | **E** |
| --- | --- | --- | --- | --- | --- |
| Impacto técnico | Medio (19.º paquete, build, refs) | Nulo hoy | Bajo hoy, alto al extraer | Bajo hoy, muy alto después | Nulo hoy |
| Impacto arquitectónico | Frontera explícita sin contenido | Frontera indefinida | Mezcla datos y comportamiento | Sin punto único de auditoría; riesgo de ciclos | Frontera **reservada** y acotada sin materializarla |
| Mantenibilidad | Mala: paquete sin dueño semántico | Media: depende de la disciplina | Mala: consumidor de un DTO arrastra los puertos | Mala: duplicación entre dominios | Buena: una regla verificable en cada migración |
| Escalabilidad | Media | Media | Baja: versionado acoplado | Baja | Alta: el paquete nace con casos reales |
| Reversibilidad | Media (borrar un paquete publicado es breaking) | Alta | Muy baja (extracción posterior = breaking de imports) | Muy baja | **Muy alta**: la reserva se levanta o se revoca sin coste |
| Compatibilidad con la visión del Core (grafo acíclico, sin paquetes vertedero, "paquete vacío es estado legítimo pero no gratuito") | Baja | Media | Baja | Muy baja | **Máxima** |
| Ventaja principal | Evita refactor de imports | Coste cero | Menos paquetes | Cohesión | Coste cero **sin** deuda provisional |
| Inconveniente principal | Vertedero vacío | Lo provisional se consolida | Acoplamiento datos/comportamiento | Ciclos | Restringe la secuencia de migración |

---

## 5. Decisión adoptada

**Alternativa E.** Contenido vinculante (recogido en el ADR):

1. `@pelayo2010/contracts` no se crea todavía; su nombre y su nivel 2 en el grafo
   quedan reservados.
2. Disparador de creación: primera frontera documentada que cruce proceso, red o
   persistencia, con productor y consumidor identificados y forma que deba
   permanecer estable. Verificado el disparador, la creación no requiere ADR nueva.
3. Prohibido alojar DTOs, payloads de evento o formas persistidas en `types`,
   `ports` o dominios mientras tanto.
4. Ninguna frontera de datos puede migrarse antes de que el paquete exista.

---

## 6. Justificación arquitectónica

- **Se adopta E** porque resuelve la pregunta real de ADR-001 —¿dónde viven los
  DTOs?— sin pagar el coste de A ni asumir la degradación de C o D. La respuesta
  es: en `contracts`, y `contracts` nace cuando haya algo que contener. La
  reserva normativa impide que la respuesta se erosione mientras tanto.
- **Se descarta A** porque materializar un paquete sin frontera real es una
  decisión de facto (RG-03) y contradice el criterio de aceptación del roadmap,
  que exige "al menos una frontera real documentada" para crear el paquete.
- **Se descarta B en su forma literal** porque su propio ADR reconoce la fuga:
  los DTOs provisionales se consolidan. E es B con la fuga sellada.
- **Se descarta C** porque acopla el versionado del contrato de datos al del
  contrato de comportamiento y obliga a arrastrar la superficie de `ports`.
- **Se descarta D** porque el riesgo de ciclos entre dominios ya es el motivo de
  ADR-003; multiplicarlo con DTOs duplicados sería agravarlo antes de resolverlo.

**Compatibilidad con lo ya aceptado:** ADR-006 aporta el inventario que evaluará
el disparador; ADR-004 sigue siendo válida sin cambios, porque los códigos de
error de frontera quedaron expresamente fuera de su alcance y siguen adscritos a
`contracts`, que aún no existe.

---

## 7. Impacto esperado en la documentación

| Documento | Impacto | Acción |
| --- | --- | --- |
| `adr/ADR-001-paquete-contracts.md` | Estado, alternativa E, disparador y condiciones | **Actualizado** |
| `ADR_INDEX.md` | Listado, grafo, prioridad, orden y registro §6 | **Actualizado** |
| `ARCHITECTURE_BASELINE_V1.md` | §6.1 (ADR-001 deja de depender de Nokai para decidirse) y §7 (F-08 parcial) | **Actualizado** |
| `CORE_PACKAGE_ARCHITECTURE.md` | §5 describía `contracts` como figura conceptual: **confirmado**, no contradicho | Sin cambios |
| `CORE_BOOTSTRAP_PLAN.md` | Histórico; su ubicación de "los contratos" en `ports` queda definitivamente descartada por la decisión, ya recogido en la jerarquía normativa | Sin cambios |
| `ADR_RESOLUTION_PLAN.md`, `CORE_ARCHITECTURE_AUDIT.md`, `ADR_006_POST_ACCEPTANCE_AUDIT.md` | Desfase de lectura (describen ADR-001 como propuesta) | Sin cambios: rango inferior, se corrigen en la próxima consolidación |
| ADR-002, 003, 004, 005, 006, 007 | Ningún estado cambia | Sin cambios |

---

## 8. Verificación

- **Grafo:** acíclico y válido. Las aristas salientes de ADR-001 se resuelven así:
  hacia ADR-002, condición **sin objeto** (no hay hogar que asignar); hacia
  ADR-004, ya estaba fuera de alcance; hacia ADR-005, la opción "fusionar
  `types` con `contracts`" queda **descartada de hecho**; hacia ADR-007, no hay
  cadencia propia de contratos que decidir mientras el paquete no exista.
- **Estados implícitos:** ninguno. Sólo ADR-001 cambia.
- **Contradicciones normativas:** ninguna. Persisten desfases de lectura en
  documentos de rango inferior, ya inventariados.
- **Roadmap:** consistente. La Fase B pierde B.1; B.2 (ADR-002) queda en espera
  del disparador, no del inventario; B.3 (ADR-003) sigue siendo el siguiente
  trabajo real.
- **Compatibilidad con lo aceptado:** ADR-004 y ADR-006 siguen íntegramente
  vigentes.
- **Freeze v1:** F-08 pasa a parcial; ningún otro criterio cambia. No declarable.

---

## 9. Qué queda desbloqueado

- **ADR-005** pierde su segunda precondición: sólo espera a ADR-003.
- **ADR-007** deja de depender de ADR-001; queda condicionada a ADR-003 y a la
  existencia de una publicación real.
- Regla operativa inmediata para el inventario de origen: al catalogar el origen
  se debe marcar qué candidatos cruzan frontera de proceso, porque ese marcado
  es exactamente la evaluación del disparador.

## 10. Qué permanece bloqueado

- **ADR-002** (validación runtime): sin paquete anfitrión, la decisión carece de
  objeto; se reactiva al activarse el disparador.
- **ADR-003** (modelos de dominio): requiere el inventario de los cinco dominios
  de identidad; es el único bloqueo que sigue dependiendo de Nokai.
- **ADR-005** y **ADR-007**: por dependencia de ADR-003.
- La creación efectiva de `@pelayo2010/contracts` y toda migración de fronteras de
  datos.
- Toda migración de código, en cualquier nivel.

**Siguiente punto de decisión:** **ADR-003**, en cuanto exista el inventario de
modelos de los cinco dominios de identidad (precondición B.3 del roadmap).
