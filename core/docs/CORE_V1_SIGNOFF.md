# CORE_V1_SIGNOFF — Certificación final de ConfÍA Core v1

> **Rango:** Certificación de cierre · **Fecha:** 2026-07-29 · **Alcance:** revisión, sin cambios de código
> **Veredicto:** **CERTIFICADO PARA MAINTENANCE MODE**

## 0. Método y evidencia

Revisión estática y verificación ejecutada sobre `core/packages/**` (21 paquetes),
`core/docs/**` y `consumer-docs/**`, tomando como referencia:
`CORE_V1_CLOSURE_REPORT.md`, `CONFIA_CORE_V1_CERTIFICATION_REPORT.md`
(no existe `CORE_V1_FINAL_ARCHITECTURE.md` ni `CORE_V1_CERTIFICATION.md` con esos
nombres exactos), `DEVICE_CORE_EXTRACTION_CANDIDATES.md`,
`DEVICE_CORE_EXTRACTION_ROADMAP.md`, ADR-001…ADR-007 y `consumer-docs/00…24`.

| Verificación | Método | Resultado |
|---|---|---|
| Compilación del monorepo | `tsc -b` | **OK**, sin errores |
| Suite de tests | `vitest run` en `core/` | **93/93 en 4 ficheros** (types 4, guardrails 52, hub-trust 15, recommendation-engine 22) |
| Grafo de dependencias | DFS sobre los 21 `package.json` | **49 aristas, 0 ciclos** |
| Dependencias externas en `src` | `rg` de imports no relativos ni `@pelayo2010/*` | **0** |
| Deep imports | `rg "@pelayo2010/*/dist|src"` en `packages/*/src` | **0** |
| Vocabulario de vertical | `rg -i "petmind|coolpet|jt808|terminalId|petId|mascota"` | **2 comentarios ilustrativos**, 0 código |
| `throw` en dominio | `rg "throw "` en `packages/*/src` | **1**, en la construcción de conjuntos de patrones de `guardrails` (fallo de programación, no de dominio) |
| Licencia | 21 `package.json` | **Apache-2.0** homogénea |

La observación **O-4** del `CORE_V1_CLOSURE_REPORT.md` (suite no re-ejecutable)
queda **resuelta**: la suite completa se ha ejecutado y pasa.

---

## 1. Arquitectura

### 1.1 Clean Architecture

| Anillo | Paquetes | Cumple |
|---|---|---|
| Entidades / vocabulario | `types` | Sí — hoja, sólo `export type` |
| Contratos de caso de uso | `ports` y el puerto especializado de cada dominio | Sí — todo método devuelve `Result`/`AsyncResult` |
| Dominio | `identity`, `authentication`, `authorization`, `relationship-authorization`, `session`, `storage`, `realtime`, `vision`, `notifications`, `kernel`, `config`, `event-bus`, `metrics`, `observability`, `hub-trust`, `recommendation-engine`, `guardrails` | Sí — puro y determinista |
| Infraestructura | `adapters` | Sí — único punto con tecnología concreta y validación (ADR-002) |

La regla de dependencia apunta siempre hacia dentro: nadie del Core depende de
`adapters` (D-4) y `types` no depende de nada (D-3).

### 1.2 SOLID

| Principio | Evidencia |
|---|---|
| SRP | Un dueño semántico por modelo (ADR-003); ningún modelo duplicado entre paquetes |
| OCP | Extensión por configuración y factorías (`createRecommendationEngine`, `createMatchingEngine`, conjuntos de patrones de `guardrails` aportados por el consumidor) |
| LSP | Los puertos son interfaces sin precondiciones ocultas; los adaptadores son sustituibles |
| ISP | Puertos estrechos y separados (`SignUpPort`, `SessionObserverPort`, `CoreStoragePort`…) en vez de una interfaz omnicomprensiva |
| DIP | El dominio depende de puertos; la implementación se inyecta desde el composition root |

### 1.3 Separación dominio / infraestructura

Cero imports de SDK en `packages/*/src`. Toda tecnología concreta entra por
factorías `create*PortAdapter` en `adapters`. Validación runtime únicamente en la
frontera (ADR-002). Reloj inyectado; sin singletons ni estado de módulo mutable.

### 1.4 Independencia de frameworks

ESM puro, `node >= 20`, sin dependencias npm de terceros ni `peerDependencies` en
los 21 paquetes. `guardrails` verificado en aislamiento tipo Cloudflare Workers.
No hay React, UI, ORM, HTTP ni SQL dentro del Core.

### 1.5 Dependencias circulares

DFS completo sobre 49 aristas internas: **0 ciclos**. `types` grado de salida 0;
`adapters` grado de entrada 0. Ninguna arista hacia arriba ni lateral (X-1, X-2).

### 1.6 Encapsulación de paquetes

La superficie pública es exactamente `src/index.ts`. Cero deep imports internos y
cero rutas `dist/`/`src/` expuestas en el campo `exports` de los publicados.

**Conforme.**

---

## 2. Agnosticismo del Core

| Comprobación | Resultado |
|---|---|
| Conceptos de **PetMindAI** | **Ninguno en código.** 2 comentarios en `hub-trust/src/profile.ts` citan PetMind/NutorAI como ejemplo de mapeo del consumidor; un test prohíbe explícitamente ese vocabulario |
| Conceptos de **CoolPet** | **0 ocurrencias** (`coolpet`, `jt808`, `terminalId`) |
| Conceptos de cualquier otra app consumidora | **0**; `petId`, `species`, `breed`, `vet` no aparecen en código |
| Reutilizabilidad de las capacidades públicas | Verificada: el motor de recomendación se ejercitó en tres dominios distintos; `guardrails` no contiene semántica de producto (los patrones los aporta el consumidor) |

**El Core permanece completamente agnóstico.** La única acción recomendable es
cosmética: reformular los dos comentarios de `profile.ts` en términos neutros
(O-3 del informe de cierre). No es bloqueante y no altera API.

---

## 3. Contratos públicos

| Paquete | Versión | Estado del contrato | Incompatibilidades reales |
|---|---|---|---|
| `@pelayo2010/types` | 0.1.0 público | Sólo tipos; cero runtime (ADR-005) | **Ninguna** |
| `@pelayo2010/recommendation-engine` | 0.1.0 público | Vocabulario `Entity`/`Provider`/`Signal`/`Policy`; factorías puras | **Ninguna** |
| `@pelayo2010/hub-trust` | 0.1.0 público | Modelo de confianza y perfil agnósticos | **Ninguna** |
| `@pelayo2010/authorization` | 0.0.0 privado | Autorización v1 por roles; la v2 relacional vive aparte | **Ninguna**; contrato no publicado aún |
| `@pelayo2010/guardrails` | 0.1.0 público | Normalización + políticas + motor síncrono; 0 dependencias | **Ninguna** |
| Otros 17 paquetes | 0.0.0 privados | Estables en workspace; superficie ya congelada | No aplican al registro |

Los dos públicos que dependen de `types` lo declaran con versión **exacta**
`0.1.0` (lockstep real). Los privados usan `"*"`, que nunca llega al registro.

No se detecta **ninguna incompatibilidad real** entre lo publicado y lo
documentado en `21-Public-Contracts.md`. Las diferencias observadas son
documentales (conteos "18 paquetes"/"47 aristas" frente a 21/49, O-2).

---

## 4. Roadmap de extracción de dispositivos

Revisión de `DEVICE_CORE_EXTRACTION_ROADMAP.md`:

| Criterio | Veredicto | Fundamento |
|---|---|---|
| Oleadas independientes | **Sí** | Cada oleada (0…6) declara sus propios paquetes, ADR y tests; ninguna consume artefactos de una posterior |
| Reversibles | **Sí** | Técnica copia + redirección de imports + borrado diferido: revertir es restaurar el import original, sin migración de datos |
| Necesarias para declarar v1 estable | **No** | Ninguna capacidad de dispositivo existe hoy en el Core; v1 es completo y coherente sin ellas |
| Ejecución condicionada a demanda real | **Sí, y así se declara** | Cada oleada exige ADR-008…ADR-013 aceptada y necesidad demostrada por ≥2 consumidores antes de escribir código |

Las tres fugas detectadas (`petId` → `SubjectId`, `terminalId` →
`ProviderDeviceRef`, `DeviceCommandName` → `CommandCatalog`) tienen resolución
diseñada y **no afectan a v1**, porque ninguna reside en el Core.

---

## 5. Maintenance Mode — reglas oficiales de evolución

### 5.1 Cambios admisibles

Un cambio en ConfÍA Core sólo se acepta si encaja en **uno** de estos supuestos y
queda documentado en la PR:

| # | Supuesto | Prueba exigida |
|---|---|---|
| M-1 | Necesidad demostrada por **dos o más** aplicaciones consumidoras | Enlace a los dos usos reales, no hipotéticos |
| M-2 | Corrección crítica | Reproducción mínima + test de regresión |
| M-3 | Problema de seguridad | Descripción del vector y test |
| M-4 | Mejora clara de rendimiento | Medición antes/después con carga representativa |
| M-5 | Mejora de estabilidad | Evidencia del fallo intermitente que elimina |

### 5.2 Cambios rechazados de oficio

| # | Rechazo | Motivo |
|---|---|---|
| R-1 | **Abstracciones preventivas** | Un solo consumidor no justifica un contrato del Core |
| R-2 | **Lógica específica de productos** | Rompe C-1 y ADR-003 |
| R-3 | **Código experimental** | El Core es superficie estable publicada |
| R-4 | **Duplicación de capacidades** | Un único dueño semántico por modelo |

### 5.3 Invariantes que ningún cambio puede romper

1. Cero dependencias npm de terceros y cero `peerDependencies`.
2. Cero ciclos y cero aristas hacia arriba o laterales.
3. Cero deep imports; la raíz es el único contrato público.
4. `Result<T, CoreError>` en lugar de excepciones (ADR-004).
5. Validación runtime sólo en `adapters` (ADR-002).
6. Versionado en lockstep bajo el scope `@pelayo2010/*` (ADR-007).
7. Cero vocabulario de vertical en `packages/**`.

### 5.4 Procedimiento

Cualquier incorporación que active un disparador T-1…T-8 de `ADR_INDEX.md` §5.1
exige **ADR nueva aceptada antes de escribir código**. Levantar el Freeze v1 sólo
es posible abriendo v2. Toda release sigue siendo lockstep: misma versión, misma
publicación, para todos los paquetes que se publiquen.

---

## 6. Observaciones residuales (no bloqueantes)

| # | Observación | Acción sugerida | Prioridad |
|---|---|---|---|
| S-1 | 17 paquetes en `0.0.0`/`private` frente a 4 en `0.1.0` público | Alinear versiones en la primera release que los publique | Media |
| S-2 | Documentos que citan "18 paquetes" y "47 aristas" | Actualizar a 21 / 49 | Baja |
| S-3 | Comentarios de ejemplo con nombres de producto en `hub-trust/src/profile.ts` | Reformular en términos neutros | Baja |
| S-4 | `throw` de programación en la construcción de conjuntos de patrones de `guardrails` | Documentarlo como precondición de arranque o convertirlo en `Result` en una futura minor | Baja |

Ninguna afecta a arquitectura, API pública ni versionado.

---

## 7. Veredicto

### **CERTIFICADO PARA MAINTENANCE MODE**

> **ConfÍA Core v1 queda oficialmente congelado para desarrollo funcional y pasa a Maintenance Mode.**

Arquitectura limpia y verificada, SOLID respetado, dominio e infraestructura
separados, independencia total de frameworks, 0 ciclos, encapsulación intacta,
agnosticismo confirmado, contratos públicos estables sin incompatibilidades
reales, suite 93/93 en verde y roadmap de dispositivos íntegramente diferido.

**Firma de auditoría:** revisión sin modificación de código, ficheros de paquete,
dependencias ni versiones. Único artefacto producido: este documento.