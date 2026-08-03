// Origen: Nokai Project — `src/core/runtime/RuntimeDecision.ts` L7-21.
// Clasificación: otro (resultado estructural del selector).

import type { Timestamp } from "@pelayo2010/types";
import type { RuntimeMode } from "./runtime-mode.js";

/** Motivo por el que el selector eligió un modo. */
export type RuntimeDecisionSource =
  | "kill_switch"
  | "health_blocked"
  | "kernel_unavailable"
  | "legacy_unavailable"
  | "mode_source"
  | "default";

/** Decisión inmutable emitida por el selector. */
export interface RuntimeDecision {
  readonly mode: RuntimeMode;
  readonly source: RuntimeDecisionSource;
  readonly reason: string;
  readonly killSwitchActive: boolean;
  readonly at: Timestamp;
}