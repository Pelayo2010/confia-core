// Origen: Nokai Project — `src/core/runtime/RuntimeLifecycle.ts` L16-36.
// Clasificación: lifecycle runtime.
//
// Máquina de estados de ejecución, distinta de la del Kernel (B04 §3.3).
// `assertTransition` (L30-36) lanzaba `InvalidArgumentError`: por ADR-004 se
// migra como `checkRuntimeTransition`, que devuelve `Result`.

import type { Result } from "@pelayo2010/types";
import type { RuntimeError } from "./errors.js";
import { coreError, err, ok } from "./result.js";

/** Estados del ciclo de vida de ejecución. */
export type RuntimeState = "stopped" | "starting" | "started" | "stopping" | "failed";

/** Transiciones válidas del runtime. Constante inmutable. */
export const RUNTIME_TRANSITIONS: Readonly<
  Record<RuntimeState, readonly RuntimeState[]>
> = {
  stopped: ["starting"],
  starting: ["started", "failed", "stopped"],
  started: ["stopping", "failed"],
  stopping: ["stopped", "failed"],
  failed: ["stopped", "starting"],
};

/** Predicado puro de transición del runtime. */
export function canRuntimeTransition(from: RuntimeState, to: RuntimeState): boolean {
  return RUNTIME_TRANSITIONS[from].includes(to);
}

/** Comprueba una transición del runtime sin lanzar (ADR-004). */
export function checkRuntimeTransition(
  from: RuntimeState,
  to: RuntimeState,
): Result<RuntimeState, RuntimeError> {
  return canRuntimeTransition(from, to)
    ? ok(to)
    : err(
        coreError(
          "RUNTIME_INVALID_TRANSITION",
          `RuntimeLifecycle: transición inválida ${from} → ${to}`,
          { from, to },
        ),
      );
}