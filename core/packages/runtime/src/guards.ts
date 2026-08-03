// Origen: Nokai Project — `src/core/framework/guards.ts` L10-59.
// Clasificación: helper.
//
// Divergencias: `assert`, `assertNonEmptyString` y `assertFiniteNumber`
// (L24-46) lanzan `InvalidArgumentError`; por ADR-004 se sustituyen por
// `require*` que devuelven `Result`. `createBrand` (L53-59) devuelve `Result`
// en lugar de lanzar. Son guards de arranque del propio runtime, no validación
// de frontera de datos externos (ADR-002, que sigue siendo de `adapters`).

import type { Branded, Result } from "@pelayo2010/types";
import type { RuntimeError } from "./errors.js";
import { coreError, err, ok } from "./result.js";

/** Predicado puro: cadena no vacía. */
export function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}

/** Predicado puro: número finito. */
export function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/** Predicado puro: objeto plano. */
export function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== "object") return false;
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/** Exige una cadena no vacía. Devuelve `Result` en lugar de lanzar. */
export function requireNonEmptyString(
  value: unknown,
  name = "value",
): Result<string, RuntimeError> {
  return isNonEmptyString(value)
    ? ok(value)
    : err(
        coreError("RUNTIME_INVALID_ARGUMENT", `${name} must be a non-empty string`, {
          name,
        }),
      );
}

/** Exige un número finito. Devuelve `Result` en lugar de lanzar. */
export function requireFiniteNumber(
  value: unknown,
  name = "value",
): Result<number, RuntimeError> {
  return isFiniteNumber(value)
    ? ok(value)
    : err(
        coreError("RUNTIME_INVALID_ARGUMENT", `${name} must be a finite number`, {
          name,
        }),
      );
}

/** Factoría de constructores de identificadores marcados nominalmente. */
export function createBrand<B extends string>(
  name: B,
): (value: string) => Result<Branded<string, B>, RuntimeError> {
  return (value: string) => {
    const checked = requireNonEmptyString(value, name);
    return checked.ok ? ok(checked.value as Branded<string, B>) : checked;
  };
}