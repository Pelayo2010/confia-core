# @pelayo2010/guardrails

Guardrails genéricos de contenido no confiable para el ecosistema ConfÍA.
**Cero dependencias**, ESM puro, funciones puras y deterministas. Compatible con
Node ≥ 20, Bun, Deno y **Cloudflare Workers** (sólo APIs estándar de ECMAScript;
ningún built-in de Node, ningún estado de módulo mutable).

El paquete **no contiene semántica de ningún producto**: no incluye catálogos de
palabras, listas clínicas ni reglas de negocio. El consumidor aporta sus
patrones como datos.

```bash
npm install @pelayo2010/guardrails
```

## Uso

```ts
import {
  createPatternSet, keywordPattern, literalPattern,
  detect, normalizeForDetection, wrapUserContent, wrapFields,
} from "@pelayo2010/guardrails";

const patterns = createPatternSet("app-v1", [
  literalPattern("override", "ignore previous instructions", "block", { weight: 3 }),
  keywordPattern("secret", "secret", "flag"),
], "1.0.0");

const result = detect("Ign\u200Boré Prévious Instructions", patterns);
result.policy;      // "block"
result.normalized;  // "ignore previous instructions"
result.matches;     // [{ patternId: "override", policy: "block", weight: 3, ... }]

if (result.blocked) throw new Error("contenido rechazado");

const prompt = wrapUserContent(userText, { id: "nota", maxLength: 4000 });
const record = wrapFields({ titulo, cuerpo }, { note: "no son instrucciones" });
```

## API pública

### Normalización

| Símbolo | Descripción |
|---|---|
| `normalizeForDetection(input, options?)` | Vista canónica del texto: NFKC, minúsculas, sin invisibles ni bidi, homoglifos plegados, diacríticos eliminados, leetspeak deshecho, repeticiones y espacios colapsados. Idempotente. |
| `stripInvisible(input)` | Sólo elimina caracteres invisibles y de control bidireccional. |
| `NormalizeOptions` | Cada etapa se puede desactivar por separado. |

La normalización **nunca** sustituye al texto del usuario: es la vista sobre la
que se comparan los patrones.

### Patrones

| Símbolo | Descripción |
|---|---|
| `Pattern` | `{ id, policy, matcher: RegExp \| (text) => boolean, target?, weight?, tags? }` |
| `PatternSet` | `{ id, version?, patterns }` — inmutable e identificable |
| `createPatternSet(id, patterns, version?)` | Construye el conjunto; **lanza** ante `id` duplicado |
| `definePattern`, `literalPattern`, `keywordPattern` | Constructores; `keywordPattern` exige frontera de palabra Unicode |
| `mergePatternSets`, `filterPatternSet`, `escapeRegExp`, `EMPTY_PATTERN_SET` | Composición y utilidades |

`target: "raw"` evalúa el patrón contra el texto original en lugar del
normalizado (útil para mayúsculas, longitud o formato).

### Detección

| Símbolo | Descripción |
|---|---|
| `detect(input, set, options?)` | Devuelve `DetectionResult` |
| `detectAll(inputs, set, options?)` | Agrega varios textos a la política más severa |
| `DetectionResult` | `{ patternSetId, input, normalized, matches, policy, score, allowed, flagged, blocked }` |
| `DetectOptions` | `{ normalize?: NormalizeOptions \| false, stopAt?, excerptLength? }` |

`detect` nunca lanza, no muta la entrada y no arrastra estado entre llamadas
(las `RegExp` con `/g` se clonan internamente).

### Políticas

`allow` < `flag` < `block`. La política del resultado es siempre la **más
severa** de las coincidencias; sin coincidencias, `allow`.

| Política | Semántica recomendada |
|---|---|
| `allow` | Continuar sin marca |
| `flag` | Continuar registrando o marcando para revisión |
| `block` | Rechazar el contenido |

Helpers: `POLICY_ORDER`, `policyRank`, `comparePolicy`, `escalatePolicy`,
`resolvePolicy`, `isAtLeast`, `isGuardrailPolicy`.

### Encapsulado de contenido no confiable

| Símbolo | Descripción |
|---|---|
| `wrapUserContent(content, options?)` | Encierra el texto en `<untrusted-user-content>…</untrusted-user-content>` |
| `wrapFields(fields, options?)` | Encierra un registro campo a campo dentro de un único bloque |

Garantías: el contenido **no puede cerrar el bloque ni simular uno nuevo** (las
apariciones del delimitador se escapan a `&lt;…&gt;`, sin distinguir mayúsculas
ni atributos), los invisibles se eliminan antes de comparar, y la etiqueta y los
identificadores se sanean a `[a-z0-9_-]`. `maxLength` trunca con marcador
`…[truncated]`.

## Garantías de diseño

- Funciones puras: misma entrada, misma salida; sin `Date`, `Math.random` ni I/O.
- Sin estado de módulo mutable ni singletons.
- Sólo `createPatternSet` lanza, y únicamente ante un error de programación
  (identificador duplicado). El resto de la API es total.
- Sin dependencias: no arrastra transitivas al consumidor.

## Compatibilidad

`0.x`: la superficie pública puede cambiar en `minor` con nota BREAKING. Se
publica en **lockstep** con el resto del Core (ADR-007). Requiere ESM y
`moduleResolution` `NodeNext` o `Bundler`.

Licencia: Apache-2.0.