// Origen: Nokai Project — `src/core/vision/jointCuePort.ts`.
// Clasificación: contrato / interfaz + tipo.
//
// Divergencia D-V4: el origen mantiene un `resolver` module-scoped mutable con
// `setJointCueResolver` / `getJointCueResolver`. Ese registro singleton es
// estado global y no es migrable al Core (mismo criterio que I-09 en
// `relationship-authorization`). Aquí el resolver se inyecta por parámetro.

import type { JointStatus } from "./pose-comparison.js";
import type { SimpleAngleName } from "./simple-pose.js";

/** Entrada para traducir una desviación en una indicación técnica. */
export interface JointCueInput {
  readonly joint: SimpleAngleName;
  readonly user: number;
  readonly ideal: number;
  readonly deviation: number;
  readonly status: JointStatus;
}

/**
 * Indicación técnica resuelta. El TEXTO es semántica de dominio (vocabulario
 * corporal/deportivo) y lo aporta la vertical, no el Core (origen L5-7).
 */
export interface JointCueResult {
  readonly message: string;
  /** Etiqueta corta de la articulación, si la vertical la proporciona. */
  readonly label?: string;
}

/** Traductor desviación → indicación. Lo implementa la vertical. */
export type JointCueResolver = (input: JointCueInput) => JointCueResult | null;

/**
 * Resuelve un cue con el resolver dado. Devuelve `null` si no hay resolver o
 * si éste no produce indicación. Función pura.
 */
export function resolveJointCue(
  input: JointCueInput,
  resolver: JointCueResolver | null,
): JointCueResult | null {
  if (!resolver) return null;
  return resolver(input);
}
