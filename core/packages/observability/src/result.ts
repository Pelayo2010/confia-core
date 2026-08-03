// Helpers internos de `Result` (ADR-004). No forman parte de la superficie
// pública: `@pelayo2010/types` no puede exportarlos (paquete sin runtime, ADR-005)
// y este paquete no declara dependencia runtime hacia `@pelayo2010/runtime`
// (ver divergencia D-O1 de `IMPLEMENTATION_OBSERVABILITY_V1.md`).
// Clasificación: helper puro.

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

/** Construye un `CoreError` con el código indicado. */
export function coreError<C extends string>(
  code: C,
  message: string,
  details?: CoreError["details"],
): CoreError & { readonly code: C } {
  return details === undefined ? { code, message } : { code, message, details };
}

/** Normaliza un valor capturado en frontera a un mensaje técnico. */
export function messageOf(cause: unknown): string {
  if (typeof cause === "string") return cause;
  if (cause instanceof Error) return cause.message;
  return String(cause);
}
