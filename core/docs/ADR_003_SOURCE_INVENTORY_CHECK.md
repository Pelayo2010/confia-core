# Verificación de prerrequisito — ¿existe el inventario de origen para ADR-003?

> **Rango normativo:** Informativo (verificación) · **Estado:** Vigente · **Registro:** `DOCUMENT_REGISTRY.md`

- **Fecha:** 2026-07-27
- **Alcance:** verificación objetiva de disponibilidad de evidencia. **No** es una decisión de ADR.
- **ADR afectada:** [ADR-003](adr/ADR-003-modelos-dominio-compartidos.md)
- **Conclusión:** **SIGUE BLOQUEADO**
- **Cambios realizados:** ninguno fuera de este documento. ADR-003 conserva su estado; no se ha tocado código, paquetes, otros ADR, Nokai ni PetMindAI.

---

## 1. Método de búsqueda

Barrido completo del repositorio buscando cualquier artefacto que pudiera cumplir
el papel de "inventario de origen":

| Comprobación | Resultado |
| --- | --- |
| Listado recursivo de `core/docs/` y `core/docs/adr/` | 11 documentos + 7 ADR; ninguno es un inventario |
| Búsqueda textual de `inventario / inventory / catálogo / matriz` en todo el repo | Sólo apariciones **prescriptivas** (documentos que *exigen* el inventario), ninguna descriptiva |
| Búsqueda de referencias a `nokai` fuera de `core/docs` | Sólo menciones narrativas en `core/README.md`, `CORE_BOOTSTRAP_PLAN.md`, READMEs de paquetes y la UI de `src/routes/index.tsx` |
| Contenido real de los 18 paquetes de `core/packages/*/src/index.ts` | Todos entre 4 y 6 líneas: exports vacíos. Cero modelos, cero tipos de dominio |
| Directorio de exportación o volcado de origen en la raíz del repo | No existe |
| `MIGRATION_TYPES_REPORT.md` (único informe que inventarió algo) | Inventarió `src/` de esta app, con resultado "sin tipos migrables"; no cubre los dominios de identidad |

---

## 2. Evidencia encontrada

**Evidencia positiva de que el inventario NO existe:**

1. `core/packages/identity`, `authentication`, `authorization`,
   `relationship-authorization` y `session` — los cinco dominios que ADR-003
   debe arbitrar — contienen exclusivamente un `index.ts` de export vacío.
2. Ningún documento del corpus enumera un solo modelo de dominio real de Nokai.
3. `ADR_RESOLUTION_PLAN.md` §7 exige para ADR-003: "inventario de modelos de los
   cinco dominios de identidad, solapamiento real entre ellos y grafo de
   referencias cruzadas". Ninguno de los tres artefactos existe.
4. La propia ADR-003 registra en sus preguntas pendientes: "¿Cuáles son
   exactamente los modelos compartidos? (requiere inventario en origen)".
5. `ADR_DECISION_REPORT_ADR-006.md` aceptó la **modalidad de acceso** a Nokai,
   no el acceso consumado: no consta ninguna lectura efectiva del origen.

**Nota documental:** el enunciado cita `core/docs/ADR_BASELINE.md`. Ese archivo
no existe; el documento vigente equivalente es
`core/docs/ARCHITECTURE_BASELINE_V1.md`. No se ha creado nada para cubrir esa
referencia.

---

## 3. Conclusión y justificación técnica

**ADR-003 sigue bloqueado.**

ADR-003 no es decidible por razonamiento arquitectónico puro, a diferencia de
ADR-004 (forma del error) o ADR-001 (existencia y momento de un paquete). Su
pregunta —*dónde vive un modelo compartido por varios dominios*— sólo tiene
respuesta si se conoce **qué modelos existen y quién los consume**. Las cuatro
alternativas (A dueño único, B paquete transversal, C elevar a `types`, D
duplicar con mapeo) se seleccionan exclusivamente en función del **grado de
solapamiento observado**:

- solapamiento nulo → A o D;
- solapamiento bajo y acíclico → A;
- solapamiento alto o con ciclos → B;
- C queda descartada de antemano por §2.1 de la arquitectura.

Decidir hoy equivaldría a escoger entre esas ramas sin el dato que las
discrimina: sería una decisión de facto (riesgo RG-03 del plan) con coste de
reversión clasificado como **Muy alto** en `ADR_RESOLUTION_PLAN.md` §3.

---

## 4. Qué información falta exactamente

| # | Dato requerido | Por qué es imprescindible |
| --- | --- | --- |
| I-1 | Lista nominal de modelos de cada uno de los cinco dominios de identidad en Nokai | Sin la lista no hay conjunto sobre el que medir solapamiento |
| I-2 | Matriz modelo × dominio consumidor (quién usa qué, no quién lo declara) | Es la que distingue "compartido" de "propio del dominio" |
| I-3 | Grafo de referencias cruzadas entre dominios, observado en el código de origen | Determina si existe ciclo real; es el único criterio que obliga a la alternativa B |
| I-4 | Marcado de acoplamiento por modelo (React / Supabase / UI / API) | Un modelo acoplado no es migrable y no debe computar en el solapamiento (condición vinculante de ADR-006) |
| I-5 | Marcado de si el modelo cruza proceso, red o persistencia | Distingue modelo de dominio de DTO de frontera; interactúa con el disparador de ADR-001 |
| I-6 | Indicación de cuál es, si lo hay, el dominio raíz del que dependen los demás | Responde a la pregunta pendiente 2 de ADR-003 |

Ninguno de estos datos puede inferirse desde este repositorio. No se han inventado.

---

## 5. Documento que habría que crear

**`core/docs/SOURCE_INVENTORY_IDENTITY.md`** — inventario de origen del bloque de
identidad, producido leyendo Nokai en la modalidad aprobada por ADR-006
(alternativa A: sólo lectura).

### Criterios mínimos de contenido para desbloquear ADR-003

1. **Trazabilidad:** cada entrada indica ruta y archivo de origen exactos; nada
   sin procedencia verificable.
2. **Cobertura completa** de los cinco dominios: `identity`, `authentication`,
   `authorization`, `relationship-authorization`, `session`. Un dominio ausente
   invalida el inventario a efectos de ADR-003.
3. **Tabla por modelo** con: nombre, dominio declarante, dominios consumidores,
   acoplamiento detectado (I-4), si cruza frontera (I-5) y veredicto
   migrable / no migrable.
4. **Matriz de solapamiento** dominio × dominio con el recuento de modelos
   compartidos.
5. **Grafo de referencias observado**, con declaración expresa de si contiene
   ciclos y cuáles.
6. **Fecha y revisión/commit del origen** sobre el que se hizo la lectura, para
   que el inventario sea reproducible y caducable.
7. **Declaración de exhaustividad**: qué se revisó y qué quedó fuera del barrido.

Con esos siete elementos, ADR-003 pasa a ser decidible y, por dependencia,
ADR-005 y ADR-007 quedan alcanzables.

---

## 6. Archivos modificados

| Archivo | Acción |
| --- | --- |
| `core/docs/ADR_003_SOURCE_INVENTORY_CHECK.md` | **Creado** (este informe) |
| Todo lo demás | Sin cambios |

No se ha modificado `ADR-003`, ni `ADR_INDEX.md`, ni
`ARCHITECTURE_BASELINE_V1.md`: al no cambiar ningún estado, actualizarlos
introduciría ruido sin contenido normativo.

---

## 7. Decisión tomada

**Ninguna decisión de arquitectura.** ADR-003 permanece `Propuesta` y bloqueada
por falta de evidencia. No se ha creado ningún ADR nuevo ni alterado ninguno
existente.

---

## 8. Riesgos restantes

| Ref. | Riesgo | Comentario |
| --- | --- | --- |
| R-03-1 | Bloqueo indefinido: ADR-006 está aceptada pero el acceso no se ha consumado (RG-02) | El programa depende de un solo paso pendiente: ejecutar la lectura del origen |
| R-03-2 | Parálisis por análisis (RG-04): ya no queda ninguna ADR decidible sin inventario | ADR-004 y ADR-001 agotaron el trabajo útil disponible durante el bloqueo |
| R-03-3 | Presión para decidir ADR-003 "provisionalmente" | Coste de reversión Muy alto; un ciclo entre dominios ya migrados obliga a re-partir paquetes |
| R-03-4 | Inventario producido de forma parcial o sin trazabilidad | Los siete criterios de §5 son la defensa; un inventario incompleto no desbloquea |
| R-03-5 | El inventario caduca si Nokai evoluciona durante la migración | Exige la política de congelación o sincronización ya prevista en ADR-006 |

**Siguiente acción concreta del programa:** ejecutar el acceso de sólo lectura
aprobado en ADR-006 y producir `core/docs/SOURCE_INVENTORY_IDENTITY.md`. Hasta
entonces, ninguna ADR adicional es resoluble.
