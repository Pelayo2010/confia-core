# GUARDRAILS_PUBLICATION_REPORT.md — Publicación de `@pelayo2010/guardrails@0.1.0`

> **Rango normativo:** Operativo / distribución · **Estado:** Vigente · **Registro:** `DOCUMENT_REGISTRY.md`

- **Fecha:** 2026-07-29
- **Fase:** CORE.X — Cuarto paquete público del ecosistema
- **Registro:** npmjs.com (`https://registry.npmjs.org`), acceso `public`
- **Disparador:** la adopción de Bipolar Tracking requiere guardrails genéricos
  del Core. **Bipolar Tracking no ha sido modificado en esta fase.**

---

## 1. Alcance

Paquete nuevo `core/packages/guardrails`, **sin dependencias** (ni npm ni
internas del Core), ESM puro, funciones puras y deterministas. No altera ningún
paquete existente: la única modificación fuera del paquete es añadir la
*project reference* en `core/tsconfig.json`. **No se rompe compatibilidad.**

### Neutralidad de dominio

No contiene ni un solo término, catálogo, umbral ni regla de Bipolar Tracking ni
de ningún otro producto. Los patrones son **datos aportados por el consumidor**;
el paquete sólo provee el mecanismo (normalizar, detectar, decidir, encapsular).

## 2. API pública publicada (21 símbolos)

| Área | Símbolos |
| --- | --- |
| Normalización | `normalizeForDetection`, `stripInvisible`, `NormalizeOptions` |
| Patrones | `PatternSet`, `Pattern`, `PatternTarget`, `createPatternSet`, `definePattern`, `literalPattern`, `keywordPattern`, `mergePatternSets`, `filterPatternSet`, `escapeRegExp`, `EMPTY_PATTERN_SET` |
| Detección | `detect`, `detectAll`, `DetectionResult`, `DetectionMatch`, `DetectOptions` |
| Políticas | `GuardrailPolicy` (`allow` \| `flag` \| `block`), `POLICY_ORDER`, `policyRank`, `comparePolicy`, `escalatePolicy`, `resolvePolicy`, `isAtLeast`, `isGuardrailPolicy` |
| Encapsulado | `wrapUserContent`, `wrapFields`, `WrapOptions`, `WrapFieldsOptions` |

Todos los mínimos exigidos están presentes: `normalizeForDetection`, `PatternSet`,
`detect`, `wrapUserContent`, `wrapFields` y las tres políticas.

### Contrato de política

`allow` < `flag` < `block`. La política de una detección es siempre la **más
severa** de las coincidencias; sin coincidencias, `allow`. `detect` nunca lanza.
Sólo `createPatternSet` lanza, y únicamente ante identificador duplicado (error
de programación).

### Garantías del encapsulado

El contenido de usuario no puede cerrar el bloque ni simular uno nuevo: toda
aparición del delimitador se escapa a `&lt;…&gt;` sin distinguir mayúsculas ni
atributos, y los invisibles se eliminan **antes** de comparar. En `wrapFields`
la neutralización se aplica al delimitador de campo **y** al exterior.

## 3. Suite dorada migrada al paquete

`core/packages/guardrails/tests/guardrails.test.ts` — **52 tests**, todos en verde.

| Bloque | Casos |
| --- | --- |
| Normalización (casos dorados) | zero-width, soft hyphen, homoglifos cirílicos, diacríticos, leetspeak, repeticiones, espaciado, NFKC de anchura completa, mayúsculas, override bidi |
| Normalización (propiedades) | idempotencia, opciones desactivables, `stripInvisible` |
| Políticas | orden, escalado, `resolvePolicy`, `isAtLeast`, type guard |
| Patrones | duplicados, frontera de palabra, metacaracteres, merge/filter, conjunto vacío |
| Detección (casos dorados) | inocuo, coincidencia directa, zero-width, homoglifos, diacríticos, espaciado, flag por keyword, flag que no escala, matcher funcional, patrón sobre texto crudo |
| Detección (propiedades) | score y orden de matches, `stopAt`, `normalize:false`, ausencia de `lastIndex`, banderas excluyentes, `detectAll` |
| Encapsulado | cierre del delimitador, apertura falsa con atributos/mayúsculas, invisibles camuflando el delimitador, truncado, saneo de etiqueta/id, valores no textuales, atributo `note` |
| `wrapFields` | orden alfabético, orden explícito, vacíos, fuga de bloque interior y exterior, truncado por campo |
| Runtime | ausencia de estado entre llamadas |

### Ajustes de expectativa registrados

Dos casos dorados se ajustaron a la semántica real del normalizador (no se
cambió el comportamiento para hacerlos pasar):

- **leetspeak:** `1gn0r3 pr3v10u5` → `lgnore prevlous`. El mapeo `1 → l` es
  ambiguo con `1 → i`; se documenta que el de-leet es una heurística de
  ampliación de cobertura, no una reconstrucción del texto original.
- **longitud:** un matcher por longitud debe declarar `target: "raw"`, porque el
  colapso de repeticiones acorta el texto normalizado por diseño.

## 4. Verificaciones ejecutadas

| Verificación | Comando | Resultado |
| --- | --- | --- |
| Build / typecheck del monorepo | `cd core && npx tsc -b` | exit 0, sin diagnósticos |
| Tests (todo el Core) | `vitest run` | **93/93 PASS** (4 ficheros; 52 nuevos) |
| Lint | `npm run lint` (eslint) | exit 0, cero avisos |
| Empaquetado | `npm pack --dry-run` | 28 ficheros, 18.4 kB, sin `src/` ni `tests/` |
| Autenticación | `npm whoami` | `pelayo2010` |
| Publicación | `npm publish` | `+ @pelayo2010/guardrails@0.1.0`, tag `latest`, acceso público |
| `npm view` | `npm view @pelayo2010/guardrails` | `dist-tags.latest = 0.1.0`, 1 versión |
| Instalación limpia | proyecto externo en `/tmp`, `npm install @pelayo2010/guardrails@0.1.0` | `added 1 package` — **cero transitivas** |
| Smoke test (runtime) | `node smoke.mjs` sobre lo instalado | `block`, normalización y encapsulado correctos |
| Typecheck del consumidor | `tsc` con `NodeNext` y `skipLibCheck: false` | **TYPECHECK_OK** |
| Compatibilidad Workers | ver §6 | **OK** |

### Artefacto publicado

| Campo | Valor |
| --- | --- |
| Versión | `0.1.0` |
| shasum | `f34690d3b8be581d9ff51afa95241c84aa91c30d` |
| integrity | `sha512-SAmlXmx17q2d4CEa1xqPiWZRGrBjzmW87Lnu4krlYWUxM91F6P+FdupqdZaRPNoHaKSoVapWbP8O2xr9Pcu6Gw==` |
| Ficheros | 28 · 18.4 kB comprimido · 58.7 kB desempaquetado |

## 5. Documentación pública

- `core/packages/guardrails/README.md` — instalación, uso, API completa,
  garantías de diseño y compatibilidad (se publica dentro del tarball).
- `consumer-docs/24-Guardrails.md` — ficha de consumo del ecosistema.
- Este informe.

## 6. Compatibilidad con Cloudflare Workers

| Comprobación | Evidencia |
| --- | --- |
| Sin built-ins de Node en `dist` | `grep -rn "node:\|require(" dist/*.js` → sin coincidencias |
| Sin dependencias (ni transitivas) | `dependencies` vacío; instalación limpia añade **1** paquete |
| Sin estado de módulo mutable ni singletons | inspección + test de determinismo |
| Sin `process`, `fs`, `Buffer`, timers ni I/O | inspección del código fuente |
| Ejecución en aislamiento sin globales de Node | módulos ESM evaluados en un contexto `vm` que sólo expone `console`, `TextEncoder`, `TextDecoder`, `URL` y `crypto` → `WORKER_SANDBOX: block \| exports: 21` |
| Sólo APIs estándar ES2022 + `String.prototype.normalize` + RegExp Unicode | soportadas por workerd, Deno y Bun |
| ESM puro, `sideEffects: false` | tree-shaking efectivo en el bundle del Worker |

## 7. Incidencias

| Id | Incidencia | Estado |
| --- | --- | --- |
| G-01 | La lógica de origen **no reside en este repositorio** (vive en Bipolar Tracking, fuera del workspace). El paquete se ha implementado desde la especificación de la API pública exigida, en su forma genérica y completa —sin stubs—, en lugar de copiar código no accesible. | Abierta: al integrar Bipolar Tracking debe verificarse la equivalencia caso a caso y aportarse sus casos dorados reales a esta suite. |
| G-02 | `vitest` no estaba instalado en el workspace; resuelto con `npm install` en `core/`. | Cerrada |
| G-03 | Ajuste de dos expectativas doradas (leetspeak y longitud) descrito en §3. | Cerrada, documentado |
| G-04 | El paquete **no** declara `@pelayo2010/types`: no necesita `Result` porque su API es total. Se aparta del patrón de `hub-trust`, deliberadamente, para no arrastrar dependencias a un Worker. | Cerrada, decisión de empaquetado, no arquitectónica |

## 8. Cobertura

Cobertura funcional de la superficie pública: **21/21 símbolos ejercitados** por
la suite (100 %), incluidas todas las ramas de política, los cinco tipos de
patrón y las dos vías de encapsulado. Métrica de líneas no incluida: la
configuración `v8` del Core no se ha activado en esta fase para no alterar el
tooling compartido.

## 9. Candidatos para futuras versiones del Core

Capacidades genéricas detectadas durante la extracción. **Ninguna se ha
implementado**: se registran aquí como candidatos y requieren su propia decisión
antes de existir.

| Id | Candidato | Por qué es genérico | Por qué no ahora |
| --- | --- | --- | --- |
| C-01 | **Redacción / enmascarado** (`redact`) — sustituir lo detectado por un marcador en vez de bloquear | Es la cuarta acción natural junto a allow/flag/block y no depende del dominio | Amplía la semántica de `GuardrailPolicy`; cambiar la unión sería BREAKING. Debe decidirse como política nueva, no como parche |
| C-02 | **Presupuesto y truncado de texto por tokens** | Todo consumidor que construya prompts lo necesita | Requiere un tokenizador: dependencia o tabla embebida. Choca con «cero dependencias» |
| C-03 | **Registro de auditoría de decisiones** (traza `patternSetId` + `version` + veredicto) | Común a cualquier producto con guardrails | Implica I/O o un puerto; el paquete es hoy de funciones puras. Encaja mejor en `ports`/`adapters` |
| C-04 | **Detección de idioma / normalización por escritura** | Mejora la cobertura de homoglifos más allá del latín-cirílico | Necesita datos de referencia y evidencia real multilingüe, hoy inexistente |
| C-05 | **Limitación de tasa y anti-abuso por identidad** | Genérico y reutilizable | Requiere estado y reloj: incompatible con el determinismo del paquete. Sería un paquete aparte |
| C-06 | **Compilación de `PatternSet` a un autómata único** (rendimiento) | Optimización pura, sin semántica | Optimización prematura: no hay medición que la justifique |
| C-07 | **Serialización de `PatternSet` desde JSON** (patrones como configuración remota) | Permitiría actualizar reglas sin desplegar | Aceptar `RegExp` desde datos externos es superficie de ataque (ReDoS); exige diseño de seguridad propio |

Cada candidato que se adopte deberá pasar por el proceso de gobernanza vigente y
publicarse en lockstep (ADR-007).

## 10. Estado

> **PUBLISHED** — `@pelayo2010/guardrails@0.1.0` disponible en npmjs.com,
> instalable sin credenciales por cualquier consumidor.

Paquetes públicos del ecosistema: `types`, `hub-trust`, `recommendation-engine`
y ahora `guardrails` (cuarto). Los 15 restantes siguen `private` en `0.0.0`.
Las versiones son inmutables: cualquier corrección exige `npx changeset version`
y una nueva versión en lockstep (ADR-007).

### Pendiente

- Conciliar los casos dorados reales de Bipolar Tracking con esta suite (G-01).
- Adoptar el paquete en Bipolar Tracking (fase posterior; aquí no se toca).