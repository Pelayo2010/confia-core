// @pelayo2010/types — superficie pública del paquete.
//
// Alcance cerrado por ADR-005: vocabulario estructural sin semántica de negocio
// y el núcleo de error serializable de ADR-004. Nada más.
// Cero runtime, cero dependencias externas, cero dependencias entre paquetes.

export type { Branded, Unbrand } from "./branded.js";
export type { UUID, Timestamp, ISODateString } from "./primitives.js";
export type {
  DeepReadonly,
  DeepPartial,
  JsonPrimitive,
  JsonValue,
  JsonObject,
  Prettify,
  RequireKeys,
  OptionalKeys,
  NonEmptyArray,
  Maybe,
} from "./utility.js";
export type {
  CoreError,
  CoreErrorCode,
  CoreErrorDetails,
  CoreErrorOf,
} from "./error.js";
export type {
  Ok,
  Err,
  Result,
  AsyncResult,
  ResultValue,
  ResultError,
} from "./result.js";
