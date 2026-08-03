# Informe de decisión — ADR-004 (Taxonomía de errores del Core)

> **Rango normativo:** Evidencia de decisión (no normativo por sí mismo; la norma es la ADR) · **Estado:** Vigente · **Registro:** `DOCUMENT_REGISTRY.md`

- **ADR resuelta:** [ADR-004](adr/ADR-004-errores-del-core.md)
- **Estado resultante:** **Aceptada** — alternativa **E**, con alcance recortado
- **Fecha:** 2026-07-27
- **Responsable:** Propietario de la arquitectura de ConfÍA Core
- **Procedimiento aplicado:** anexo A de `ADR_DECISION_REPORT_ADR-006.md` (gobernanza mínima)
- **Naturaleza:** exclusivamente documental. No se ha tocado código, paquetes, Nokai ni PetMindAI.

---

## 1. Resumen ejecutivo

ADR-004 era la única ADR de contenido técnico resoluble sin el inventario de
origen (`ADR_RESOLUTION_PLAN.md` §1 y §4). Se resuelve adoptando una alternativa
que no estaba en el ADR original y que aparece durante el análisis: la **E**.

La forma canónica del fallo en ConfÍA Core es un **objeto plano serializable**
—unión discriminada con `code`, `message` y `details` opcional— declarado en
`@pelayo2010/types`, sin clases ni runtime. Los puertos expresan el fallo como
`Result<T, CoreError>`. La conversión a excepciones, stack trace y telemetría
sucede sólo en `adapters` y `observability`.

La decisión se cierra con **alcance recortado**: no fija el catálogo de códigos
de frontera (ADR-001), ni la forma del error de validación (ADR-002), ni la lista
literal de variantes (depende del inventario habilitado por ADR-006). Ese recorte
es lo que permite cerrarla hoy sin violar la precondición B.4 del roadmap.

---

## 2. Alternativas consideradas

| ID | Alternativa | Procedencia |
| --- | --- | --- |
| A | Uniones discriminadas en `types` | ADR original |
| B | Paquete `@pelayo2010/errors` con clases | ADR original |
| C | Errores en `kernel` | ADR original |
| D | Cada paquete define los suyos | ADR original |
| E | Núcleo serializable en `types` + `Result` + adaptación en bordes | **Añadida en este análisis** |

---

## 3. Análisis comparativo

| Dimensión | A | B | C | D | **E** |
| --- | --- | --- | --- | --- | --- |
| Impacto técnico | Bajo | Alto (runtime compartido) | Alto | Bajo por paquete, alto en conjunto | Medio (estilo `Result` en todas las firmas) |
| Impacto arquitectónico | Preserva la hoja pura | Nuevo nodo transversal | Invierte el rol de `kernel`; riesgo de ciclo | Sin taxonomía; frontera inconsistente | Preserva la hoja pura y fija el estilo |
| Mantenibilidad | Buena, pero incompleta | Punto único, pero cambio global | Mala: `kernel` universal | Mala: N dialectos | Buena: un solo tipo, sin runtime que versionar |
| Escalabilidad | Media | Media | Baja | Baja | Alta: serializable cruza red y proceso |
| Reversibilidad | Alta | Baja (retirar un paquete usado es breaking) | Muy baja | Muy baja | Media-alta: envolver un objeto plano en clases luego es aditivo; lo inverso no |
| Observabilidad / stack trace | Débil | Fuerte | Fuerte | Variable | Suficiente: resuelta en el borde, donde hay runtime |
| Ventaja principal | Pureza | `instanceof`, jerarquía | Sin paquete nuevo | Autonomía | Pureza + serializabilidad + estilo definido |
| Inconveniente principal | No decide el estilo | Runtime universal | Ciclos | Imposible mapear a frontera | Verbosidad de `Result` |
| Compatibilidad con la visión de ConfÍA Core (`types` hoja sin dependencias, grafo acíclico, Core desacoplado del transporte) | Alta | Baja | Muy baja | Baja | **Máxima** |

---

## 4. Decisión adoptada

**Alternativa E.** Consecuencias vinculantes, ya recogidas en el ADR:

1. `@pelayo2010/types` permanece sin runtime; prohibido `class ... extends Error` allí.
2. Los puertos declaran el fallo como `Result<T, CoreError>`.
3. Sólo `adapters` y `observability` traducen a excepciones y stack traces.
4. El error es serializable por construcción.

---

## 5. Justificación técnica

- **Se adopta E** porque es la única que satisface simultáneamente las tres
  invariantes ya normativas del corpus: `types` como hoja sin dependencias
  (`CORE_PACKAGE_ARCHITECTURE.md` §7), grafo acíclico, y un Core independiente
  del transporte —lo que exige errores que crucen fronteras sin perder
  información.
- **Se descarta A** por incompleta: acierta en el hogar pero no decide estilo ni
  serializabilidad, dejando abierto justo lo que causa divergencia entre
  migraciones. E es A terminada.
- **Se descarta B** porque un paquete de runtime importado por los 18 restantes
  crea el acoplamiento transversal que el propio Core intenta evitar, con coste
  de reversión alto y sin necesidad demostrada mientras no exista inventario.
- **Se descarta C** porque convierte el paquete de composición en dependencia
  universal e invierte la dirección del grafo; es el riesgo de ciclo más caro.
- **Se descarta D** porque sin taxonomía común el mapeo de errores a códigos de
  frontera es imposible y homogeneizar después sería breaking en toda firma
  pública.

---

## 6. Riesgos residuales

| Ref. | Riesgo | Mitigación |
| --- | --- | --- |
| R-04-1 | El origen (Nokai) usa clases de error extensamente y la adaptación encarece la migración | El inventario de ADR-006 lo revelará antes de migrar; la adaptación es mecánica y local al borde |
| R-04-2 | Verbosidad de `Result` genera presión para lanzar excepciones dentro del Core | Regla explícita en el ADR; verificable por revisión y, más adelante, por lint |
| R-04-3 | El catálogo de variantes crece sin control al no estar cerrado | La lista literal se fija tras el inventario, dentro del alcance de ADR-001/002 |
| R-04-4 | Necesidad futura de stack trace en niveles bajos | La forma plana admite un campo de traza opcional de manera aditiva |
| R-04-5 | El recorte de alcance se interpreta como decisión completa | Recorte declarado en el ADR y en este informe; ADR-001 y ADR-002 siguen `Propuestas` |

---

## 7. Impacto esperado en la documentación

| Documento | Impacto | Acción |
| --- | --- | --- |
| `adr/ADR-004-errores-del-core.md` | Cambio de estado, alternativa E, decisión y recorte | **Actualizado** |
| `ADR_INDEX.md` | Estado, prioridad, grafo, orden y registro §6 | **Actualizado** |
| `ARCHITECTURE_BASELINE_V1.md` | §6.2 (ADR-004 ya no es "por debatir") y nota en §7 | **Actualizado** |
| `CORE_PACKAGE_ARCHITECTURE.md` | §7 y §8 quedan **confirmados**, no contradichos: E ratifica `types` sin runtime | Sin cambios |
| `CORE_BOOTSTRAP_PLAN.md` | Documento histórico; no trata errores | Sin cambios |
| `ADR_RESOLUTION_PLAN.md` | Desfase de lectura previsto (describe ADR-004 como propuesta) | Sin cambios (rango inferior; se corregirá en la próxima consolidación) |
| `CORE_ARCHITECTURE_AUDIT.md` | Documento de fecha; refleja el estado del día de la auditoría | Sin cambios |
| ADR-001, 002, 003, 005, 006, 007 | Ningún estado cambia | Sin cambios |

---

## 8. Verificación

- **Grafo:** sigue acíclico. Las aristas 001→004 y 002→004 quedan satisfechas por
  recorte de alcance, no eliminadas.
- **Contradicciones:** ninguna normativa. Persiste sólo un desfase de lectura en
  `ADR_RESOLUTION_PLAN.md` §3/§5/§6, documento de rango inferior al ADR aceptado.
- **Estados implícitos:** ningún otro ADR cambia de estado.
- **Roadmap:** consistente. Fase A queda completa (ADR-006 cerrada + ADR-004
  cerrada anticipadamente); la Fase B pierde el ítem B.4.
- **Freeze v1:** no se cumple ningún criterio nuevo; siguen pendientes F-05,
  F-06, F-08, F-09, F-10, F-11 y F-12.

---

## 9. Qué queda desbloqueado

- ADR-005 pierde una de sus tres precondiciones (quedan ADR-001 y ADR-003).
- Los futuros puertos migrados ya tienen forma de fallo obligatoria: ninguna
  migración necesitará inventar su estilo de error.
- El diseño de `observability` puede avanzar sabiendo que la traducción a
  excepciones y trazas es responsabilidad suya y de `adapters`.

## 10. Qué sigue bloqueado

- El catálogo de códigos de error de frontera → **ADR-001**.
- La forma del error de validación → **ADR-002**.
- La lista literal de variantes de `CoreError` → inventario de origen (**ADR-006**).
- Toda migración de código, en cualquier nivel.
- La implementación de las consecuencias vinculantes de esta decisión: no se
  escribe ni una línea hasta que exista el inventario.

**Siguiente punto de decisión:** **ADR-001**, en cuanto exista el inventario de
al menos una frontera real (precondición B.1 del roadmap).
