// @pelayo2010/guardrails — superficie pública del paquete.
//
// Guardrails genéricos de contenido no confiable: normalización previa a la
// detección, conjuntos de patrones, motor de detección con políticas
// allow/flag/block y encapsulado de contenido de usuario.
// Cero dependencias, cero estado de módulo, cero semántica de producto.

export type { NormalizeOptions } from "./normalize.js";
export { normalizeForDetection, stripInvisible } from "./normalize.js";

export type { GuardrailPolicy } from "./policy.js";
export {
  POLICY_ORDER,
  policyRank,
  comparePolicy,
  escalatePolicy,
  resolvePolicy,
  isAtLeast,
  isGuardrailPolicy,
} from "./policy.js";

export type { Pattern, PatternSet, PatternTarget } from "./patterns.js";
export {
  definePattern,
  literalPattern,
  keywordPattern,
  createPatternSet,
  mergePatternSets,
  filterPatternSet,
  escapeRegExp,
  EMPTY_PATTERN_SET,
} from "./patterns.js";

export type { DetectionMatch, DetectionResult, DetectOptions } from "./detect.js";
export { detect, detectAll } from "./detect.js";

export type { WrapOptions, WrapFieldsOptions } from "./wrap.js";
export { wrapUserContent, wrapFields } from "./wrap.js";