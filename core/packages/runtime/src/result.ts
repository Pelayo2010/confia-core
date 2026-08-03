// Factorías puras de `Result` (ADR-004). `@pelayo2010/types` no puede exportarlas
// porque es un paquete sin runtime (ADR-005 §2); su lugar natural es el
// paquete que ejecuta, es decir `runtime` (B04 criterio C-3).
// Clasificación: helper.

import type { CoreError, Err, Ok, Result } from "@pelayo2010/types";

/** Construye la rama de éxito. */
export function ok<T>(value: T): Ok<T> {
  return { ok: true, value };
}

/** Construye la rama de fallo. */
export function err<E>(error: E): Err<E> {
  return { ok: false, error };
}

/** `true` si el resultado es la rama de éxito (estrecha el tipo). */
export function isOk<T, E>(result: Result<T, E>): result is Ok<T> {
  return result.ok;
}

/** `true` si el resultado es la rama de fallo (estrecha el tipo). */
export function isErr<T, E>(result: Result<T, E>): result is Err<E> {
  return !result.ok;
}

/** Normaliza un valor desconocido capturado en frontera a un mensaje técnico. */
export function messageOf(cause: unknown): string {
  if (typeof cause === "string") return cause;
  if (cause instanceof Error) return cause.message;
  return String(cause);
}

/** Construye un `CoreError` con el código indicado. */
export function coreError<C extends string>(
  code: C,
  message: string,
  details?: CoreError["details"],
): CoreError & { readonly code: C } {
  return details === undefined ? { code, message } : { code, message, details };
}