// Helpers internos de `Result` (ADR-004). No forman parte de la superficie
// pública. Duplicados por diseño: `@pelayo2010/types` no emite runtime (ADR-005).

import type { CoreError, Err, Ok } from "@pelayo2010/types";

export function ok<T>(value: T): Ok<T> {
  return { ok: true, value };
}

export function err<E>(error: E): Err<E> {
  return { ok: false, error };
}

export function coreError<C extends string>(
  code: C,
  message: string,
  details?: CoreError["details"],
): CoreError & { readonly code: C } {
  return details === undefined ? { code, message } : { code, message, details };
}