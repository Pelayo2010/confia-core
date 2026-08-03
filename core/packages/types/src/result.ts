// Estilo de resultado del Core (ADR-004): `Result<T, CoreError>` en los puertos.
// Sólo tipos: los constructores `ok`/`err` son valores de runtime y quedan
// prohibidos en este paquete por ADR-005 §2.

import type { CoreError } from "./error.js";

/** Rama de éxito. */
export interface Ok<T> {
  readonly ok: true;
  readonly value: T;
}

/** Rama de fallo. */
export interface Err<E> {
  readonly ok: false;
  readonly error: E;
}

/** Unión discriminada de éxito/fallo. El fallo por defecto es `CoreError`. */
export type Result<T, E = CoreError> = Ok<T> | Err<E>;

/** Resultado potencialmente asíncrono. */
export type AsyncResult<T, E = CoreError> = Promise<Result<T, E>>;

/** Extrae el tipo de éxito de un `Result`. */
export type ResultValue<R> = R extends Ok<infer T> ? T : never;

/** Extrae el tipo de fallo de un `Result`. */
export type ResultError<R> = R extends Err<infer E> ? E : never;
