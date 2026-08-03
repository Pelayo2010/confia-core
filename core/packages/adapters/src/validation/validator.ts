// Validación runtime de frontera (ADR-002): el único punto del Core donde un
// valor `unknown` se comprueba antes de entrar al dominio. Sin dependencias
// externas: la elección de librería sigue diferida por ADR-002.
// Cero `throw`: toda comprobación devuelve `Result` (ADR-004).

import type { Result } from "@pelayo2010/types";
import type { AdapterError } from "../errors.js";
import { coreError, err, ok } from "../result.js";

/** Comprobación de frontera de un valor desconocido. */
export type Validator<T> = (input: unknown, path?: string) => Result<T, AdapterError>;

function invalid(path: string | undefined, expected: string): Result<never, AdapterError> {
  const at = path ?? "$";
  return err(
    coreError("ADAPTER_VALIDATION", `${at}: expected ${expected}`, {
      path: at,
      expected,
    }),
  );
}

/** Cadena no vacía salvo que `allowEmpty` lo permita. */
export function stringValidator(options: { readonly allowEmpty?: boolean } = {}): Validator<string> {
  return (input, path) => {
    if (typeof input !== "string") return invalid(path, "string");
    if (options.allowEmpty !== true && input.length === 0) {
      return invalid(path, "non-empty string");
    }
    return ok(input);
  };
}

/** Número finito. */
export function numberValidator(): Validator<number> {
  return (input, path) => {
    if (typeof input !== "number" || !Number.isFinite(input)) {
      return invalid(path, "finite number");
    }
    return ok(input);
  };
}

/** Booleano estricto. */
export function booleanValidator(): Validator<boolean> {
  return (input, path) => {
    if (typeof input !== "boolean") return invalid(path, "boolean");
    return ok(input);
  };
}

/** Cadena perteneciente a un conjunto cerrado. */
export function enumValidator<T extends string>(values: readonly T[]): Validator<T> {
  return (input, path) => {
    if (typeof input !== "string" || !values.includes(input as T)) {
      return invalid(path, `one of [${values.join(", ")}]`);
    }
    return ok(input as T);
  };
}

/** Lista homogénea. */
export function arrayValidator<T>(item: Validator<T>): Validator<readonly T[]> {
  return (input, path) => {
    if (!Array.isArray(input)) return invalid(path, "array");
    const out: T[] = [];
    for (let i = 0; i < input.length; i += 1) {
      const result = item(input[i], `${path ?? "$"}[${i}]`);
      if (!result.ok) return result;
      out.push(result.value);
    }
    return ok(out);
  };
}

/** Registro plano `unknown`; no interpreta los valores. */
export function recordValidator(): Validator<Readonly<Record<string, unknown>>> {
  return (input, path) => {
    if (typeof input !== "object" || input === null || Array.isArray(input)) {
      return invalid(path, "object");
    }
    return ok(input as Readonly<Record<string, unknown>>);
  };
}

/** Hace opcional una comprobación: `undefined` es válido. */
export function optional<T>(inner: Validator<T>): Validator<T | undefined> {
  return (input, path) => (input === undefined ? ok(undefined) : inner(input, path));
}

/** Comprobación de un objeto campo a campo. Los campos no declarados se descartan. */
export function objectValidator<T extends Readonly<Record<string, unknown>>>(shape: {
  readonly [K in keyof T]: Validator<T[K]>;
}): Validator<T> {
  return (input, path) => {
    const asRecord = recordValidator()(input, path);
    if (!asRecord.ok) return asRecord;
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(shape)) {
      const validator = shape[key as keyof T];
      const result = validator(asRecord.value[key], `${path ?? "$"}.${key}`);
      if (!result.ok) return result;
      if (result.value !== undefined) out[key] = result.value;
    }
    return ok(out as T);
  };
}