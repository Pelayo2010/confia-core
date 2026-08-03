// Helpers internos de `Result` (ADR-004). No forman parte de la superficie
// pública: `@pelayo2010/types` no puede exportarlos (ADR-005).
// Clasificación: helper.

import type { CoreError, Err, Ok } from "@pelayo2010/types";

/** Construye la rama de éxito. */
export function ok<T>(value: T): Ok<T> {
  return { ok: true, value };
}

/** Construye la rama de fallo. */
export function err<E>(error: E): Err<E> {
  return { ok: false, error };
}

/** Construye un `CoreError` con el código indicado. */
export function coreError<C extends string>(
  code: C,
  message: string,
  details?: CoreError["details"],
): CoreError & { readonly code: C } {
  return details === undefined ? { code, message } : { code, message, details };
}

/** Normaliza un valor capturado en la frontera a un mensaje técnico. */
export function messageOf(cause: unknown): string {
  if (typeof cause === "string") return cause;
  if (cause instanceof Error) return cause.message;
  return String(cause);
}