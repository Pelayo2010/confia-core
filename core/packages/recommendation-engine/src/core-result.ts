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

/** Redondeo determinista a 6 decimales: evita deriva de coma flotante. */
export function round6(value: number): number {
  return Math.round(value * 1e6) / 1e6;
}

/** Acota un número al rango [0, 1]. `NaN` colapsa a 0. */
export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (value < 0) return 0;
  if (value > 1) return 1;
  return value;
}