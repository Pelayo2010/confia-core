// Origen: Nokai Project — `src/core/framework/lifecycle.ts` L33-39
// (`assertTransition`).
// Clasificación: lifecycle runtime (validación de transición).
//
// B04 A-4: el contrato (`LifecycleState`, `canTransition`, `Lifecycle`) vive en
// `@pelayo2010/kernel`; aquí sólo la comprobación que en el origen lanzaba
// `InvalidStateError`. Por ADR-004 devuelve `Result`.

import type { Result } from "@pelayo2010/types";
import { canTransition, type LifecycleState } from "@pelayo2010/kernel";
import type { RuntimeError } from "./errors.js";
import { coreError, err, ok } from "./result.js";

/** Comprueba una transición del ciclo de vida del Kernel sin lanzar. */
export function checkTransition(
  from: LifecycleState,
  to: LifecycleState,
): Result<LifecycleState, RuntimeError> {
  return canTransition(from, to)
    ? ok(to)
    : err(
        coreError(
          "RUNTIME_INVALID_TRANSITION",
          `Illegal lifecycle transition: ${from} -> ${to}`,
          { from, to },
        ),
      );
}