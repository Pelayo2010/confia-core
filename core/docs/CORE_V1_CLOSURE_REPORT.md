# CORE_V1_CLOSURE_REPORT — Cierre oficial de ConfÍA Core v1

> **Rango:** Auditoría de cierre · **Fecha:** 2026-07-29 · **Alcance:** revisión, sin cambios de código
> **Veredicto:** **APTO PARA CIERRE v1** con 4 observaciones menores (ninguna bloqueante).

## 0. Método

Revisión estática del repositorio: `core/packages/**` (21 directorios de paquete),
`core/docs/**` (66 documentos), `consumer-docs/**` (25 documentos) y los
`package.json` de todos los paquetes. Verificaciones ejecutadas en esta sesión:

| Verificación | Comando / método | Resultado |
|---|---|---|
| Compilación de todo el monorepo | `tsc -b` (`bun run typecheck`) | **OK**, sin errores |
| Grafo de dependencias internas | análisis de los `package.json` | **49 aristas, 0 ciclos** |
| Deep imports | `rg "@pelayo2010/<pkg>/…"` en `packages/*/src` | **0 ocurrencias** |
| Dependencias externas en `src` | `rg` de imports no relativos y no `@pelayo2010/*` | **0 ocurrencias** |
| Fuga de dominio de consumidores | `rg -i "petmind|coolpet|pet_?id|terminalId|mascota"` | **0 usos reales** (ver §7) |
| Versiones publicadas | `npm view @pelayo2010/<pkg> version` | `types`, `hub-trust`, `recommendation-engine`, `guardrails` = **0.1.0** |
| Licencia | campo `license` de los 21 `package.json` | **Apache-2.0** en todos |
| Suite de tests | no re-ejecutada en esta sesión (ver O-4) | evidencia previa: 41/41 Core + 52 guardrails |

---

## 1. Arquitectura por capas

El monorepo mantiene los 8 niveles del Freeze v1. Comprobación de que ninguna
dependencia declarada apunta a un nivel igual o superior:

| Nivel | Paquetes | Aristas hacia arriba | Aristas laterales |
|---|---|---|---|
| 1 | `types` | 0 | 0 |
| 2 | `ports` | 0 | 0 |
| 3 | `identity` | 0 | 0 |
| 4 | `authentication`, `config`, `kernel`, `runtime` | 0 | 0 |
| 5 | `authorization`, `event-bus`, `metrics`, `observability` | 0 | 0 |
| 6 | `relationship-authorization` | 0 | 0 |
| 7 | `session`, `storage`, `realtime`, `vision`, `notifications` | 0 | 0 |
| 8 | `adapters` | 0 | 0 |
| — | `hub-trust`, `recommendation-engine`, `guardrails` (satélites) | 0 | 0 |

`observability → runtime` se mantiene como dependencia **sólo de tipos**
(`import type`), conforme a D-5 de `04-Dependency-Map.md`.

**Veredicto:** conforme.

## 2. Separación dominio / infraestructura

| Comprobación | Estado |
|---|---|
| Ningún paquete de dominio importa un SDK concreto | **OK** (0 imports externos en `packages/*/src`) |
| Toda tecnología concreta entra por factorías `create*PortAdapter` en `adapters` | **OK** |
| Validación sólo en frontera (ADR-002) | **OK**: los esquemas viven en `adapters`; `types`/`ports` son cero-runtime |
| Nadie del Core depende de `adapters` (D-4) | **OK** |
| Cero singletons / cero estado de módulo mutable | **OK** por inspección: todas las factorías devuelven instancias |
| Reloj inyectado (R-4) | **OK**: no hay `Date.now()` en datos de dominio |

**Veredicto:** conforme.

## 3. Contratos públicos

La superficie pública es exactamente lo exportado por `src/index.ts` de cada
paquete. Revisión de los índices:

- `types`: sólo `export type` (branded, primitivos, utilidades, `CoreError`, `Result`). Cero runtime. Coherente con ADR-005.
- `ports`: sólo interfaces y firmas; todo método devuelve `Result`/`AsyncResult`.
- `authentication`, `authorization`, `identity`, `session`, `storage`, `realtime`, `vision`, `notifications`: tipos de dominio + puerto especializado.
- `recommendation-engine` y `hub-trust`: exportan factorías `create*` y funciones puras, sin estado global.
- `guardrails`: cero dependencias, API estable de normalización + políticas + motor síncrono.

No se detectan exports accidentales de internos ni rutas `dist/`/`src/` expuestas
en `exports` de los `package.json` publicados.

**Veredicto:** conforme. No se ha modificado ninguna API pública en esta revisión.

## 4. Estabilidad de los paquetes npm

| Paquete | `package.json` | npmjs | Estado |
|---|---|---|---|
| `@pelayo2010/types` | 0.1.0, público | 0.1.0 | **Publicado y estable** |
| `@pelayo2010/hub-trust` | 0.1.0, público | 0.1.0 | **Publicado y estable** |
| `@pelayo2010/recommendation-engine` | 0.1.0, público | 0.1.0 | **Publicado y estable** |
| `@pelayo2010/guardrails` | 0.1.0, público | 0.1.0 | **Publicado y estable** |
| Otros 17 paquetes | 0.0.0, `private: true` | — | **No publicados**, por diseño |

`hub-trust` y `recommendation-engine` declaran `@pelayo2010/types` con versión
**exacta** `0.1.0` (lockstep real, no rango). Los paquetes privados usan `"*"`,
que sólo resuelve dentro del workspace y nunca llega al registro.

**Veredicto:** conforme, con la observación O-1.

## 5. Cumplimiento de ADR

| ADR | Enunciado | Verificación | Estado |
|---|---|---|---|
| ADR-001 | `contracts` no se crea, nombre reservado | no existe `packages/contracts` | **Cumple** |
| ADR-002 | Validación runtime sólo en `adapters` | `types`/`ports` sin runtime | **Cumple** |
| ADR-003 | Propiedad semántica única | ningún modelo duplicado entre paquetes | **Cumple** |
| ADR-004 | `CoreError` plano + `Result`, cero `throw` | sin `throw` en `packages/*/src` | **Cumple** |
| ADR-005 | `types` como hoja estructural | 0 dependencias, sólo tipos | **Cumple** |
| ADR-006 | Origen Nokai de sólo lectura | trazas de origen en cabeceras de fichero | **Cumple** |
| ADR-007 | Lockstep y scope `@pelayo2010/*` | 4 públicos en 0.1.0; sin `@confia/*` ni `@pelayo20210/*` | **Cumple** (ver O-1) |

ADR-008 … ADR-013 (previstos para la extracción de dispositivos) siguen **sin
abrir**, lo cual es correcto: el Freeze v1 no puede levantarse dentro de v1.

## 6. Dependencias circulares

Recorrido DFS completo sobre las 49 aristas internas declaradas: **0 ciclos**
de cualquier longitud. `types` es hoja (grado de salida 0) y `adapters` es raíz
(grado de entrada 0). Coincide con `DEPENDENCY_GRAPH_VERIFICATION.md`.

> Nota: el documento histórico registra 47 aristas; hoy son **49** por la
> incorporación de `hub-trust → types` y `recommendation-engine → types`. No es
> una desviación arquitectónica, sino desactualización documental (O-2).

## 7. Ausencia de lógica de aplicaciones consumidoras

Búsqueda de vocabulario de vertical en `packages/**`:

| Término | Ocurrencias | Naturaleza |
|---|---|---|
| `petmind` | 3 | 2 en comentarios de `hub-trust/src/profile.ts` como *ejemplo* de mapeo del consumidor; 1 en el test que **prohíbe** ese vocabulario |
| `pet`, `species`, `breed`, `vet`… | 0 en código | cubiertos por el test negativo de `hub-trust/tests/trust.test.ts:184` |
| `coolpet` | 0 | — |
| `terminalId` | 0 | — |
| `petId` | 0 | — |
| `nokai` | 12 | todas en comentarios `// Origen:` de trazabilidad ADR-006 |

**Confirmado: ninguna responsabilidad propia de PetMindAI permanece dentro del
Core.** Las únicas apariciones son comentarios ilustrativos y una prueba
automatizada que garantiza la agnosticidad. Recomendación menor: reformular los
dos comentarios de `profile.ts` en términos neutros (O-3).

## 8. Consistencia del versionado

- Lockstep respetado: los 4 públicos comparten `0.1.0` y la misma release.
- Los 17 privados en `0.0.0` no rompen lockstep porque no se publican; se
  alinearán en el momento de su primera publicación.
- Licencia `Apache-2.0` homogénea en los 21 `package.json`; no queda ninguna
  referencia a `UNLICENSED`.
- `engines: node >= 20`, ESM puro, sin `peerDependencies` en ningún paquete.

## 9. Documentación

| Conjunto | Volumen | Estado |
|---|---|---|
| `core/docs/` | 66 documentos (ADR, implementación, auditorías, publicación) | Completo y trazable vía `DOCUMENT_REGISTRY.md` |
| `consumer-docs/` | 25 documentos normativos (00 … 24) | Completo; cubre arquitectura, catálogo, adopción, glosario y guardrails |
| ADR | 7 aceptados, índice actualizado | Completo |
| Informes de publicación | npm, GitHub Packages, guardrails, licencia | Completos |

Única brecha: la cifra de aristas en `DEPENDENCY_GRAPH_VERIFICATION.md` y el
conteo "18 paquetes" en varios documentos, que hoy son **21** directorios
(18 del Freeze + `hub-trust`, `recommendation-engine`, `guardrails`).

## 10. Responsabilidades de los paquetes solicitados

| Paquete | Responsabilidad declarada | ¿Única y clara? | Evidencia |
|---|---|---|---|
| `types` | Vocabulario estructural + núcleo de error/resultado | **Sí** | 0 deps, sólo `export type`; ADR-005 |
| `recommendation-engine` | Pipeline de recomendación agnóstico (catálogo, matching, ranking, políticas, explicación, auditoría, serialización) | **Sí** | Sólo depende de `types`; vocabulario `Entity`/`Provider`/`Signal`, sin dominio |
| `hub-trust` | Modelo de confianza y perfil de proveedor agnóstico | **Sí** | Test que prohíbe vocabulario de vertical |
| `authorization` | Autorización v1 por **roles** | **Sí** | La v2 relacional vive en `relationship-authorization`; frontera documentada en el propio índice |
| `guardrails` | Normalización de texto, políticas y detección; patrones aportados por el consumidor | **Sí** | 0 dependencias, compatible con Workers |
| Device capabilities | **No existen en el Core** | n/a | No hay paquetes de dispositivo; sólo los documentos de análisis y roadmap |

> Aclaración importante: el Core v1 **no contiene ninguna capacidad de
> dispositivo**. `DEVICE_CORE_EXTRACTION_CANDIDATES.md` y
> `DEVICE_CORE_EXTRACTION_ROADMAP.md` son documentos de planificación; su
> materialización pertenece a v2 y exige ADR-008…ADR-013.

## 11. Estado del roadmap de extracción

| Oleada | Contenido | Versión prevista | Estado |
|---|---|---|---|
| 0 | Gobernanza y ADR-008…013 | — | **No iniciada** |
| 1 | `device-telemetry`, `device-platform` | 0.2.0 | Planificada |
| 2 | `http-resilience` | 0.3.0 | Planificada |
| 3 | Sync kernel | 0.4.0 | Planificada |
| 4 | Device management | 0.5.0 | Planificada |
| 5 | Device commands | 0.6.0 | Planificada |
| 6 | `binary-codec`, `device-testing` | 0.7.0 | Planificada |

Las tres fugas de dominio (`petId` → `SubjectId`, `terminalId` →
`ProviderDeviceRef`, `DeviceCommandName` → `CommandCatalog`) tienen resolución
diseñada y **no afectan al cierre de v1**, porque ninguna de ellas está hoy
dentro del Core.

## 12. Observaciones (no bloqueantes)

| # | Observación | Recomendación | Prioridad |
|---|---|---|---|
| O-1 | 17 paquetes en `0.0.0`/`private` frente a 4 en `0.1.0` público: el lockstep sólo es efectivo sobre lo publicado | Al publicar la siguiente tanda, alinear todos a la misma versión en una única release | Media |
| O-2 | Documentos que citan "18 paquetes" y "47 aristas" | Actualizar a 21 paquetes / 49 aristas en `DEPENDENCY_GRAPH_VERIFICATION.md` y `03-Package-Catalog.md` | Baja |
| O-3 | Comentarios en `hub-trust/src/profile.ts` mencionan PetMind y NutorAI como ejemplos | Reformular en términos neutros ("el consumidor mapea aquí…") | Baja |
| O-4 | La suite de tests no pudo re-ejecutarse en este entorno (`vitest` no resuelto tras `bun install` incompleto); `tsc -b` sí se ejecutó y pasó | Re-ejecutar `bun run test` en CI antes de etiquetar la release de cierre | Media |

## 13. Veredicto de cierre

ConfÍA Core v1 **cumple los criterios de cierre**: arquitectura por capas
íntegra, cero ciclos, cero dependencias externas, cero deep imports, contratos
públicos estables, 7 ADR aceptados y cumplidos, licencia homogénea y ausencia
total de responsabilidades de PetMindAI.

Las cuatro observaciones son documentales u operativas y pueden resolverse sin
tocar arquitectura ni API pública. Recomendación: cerrar v1 tras ejecutar O-4 en
CI y aplicar O-2/O-3 como tarea documental.

**Firma de auditoría:** revisión estática sin modificación de código, ficheros ni
paquetes. Único artefacto producido: este documento.