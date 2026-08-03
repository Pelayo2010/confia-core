// Origen: Nokai Project — `src/core/runtime/LegacyRetirement.ts` L22-71.
// Clasificación: helper puro (política de ejecución sobre providers).
//
// Divergencia D-R4: `reportRetirementTransition` (L77-93) NO se migra: emite
// métricas por `MetricsSink`, propiedad de `observability` (B04 §3.4).
// Divergencia D-R5: `LEGACY_INVENTORY` y `verifyNoLegacyReferences`
// (L100-138) NO se migran: son inventario del código legacy de la vertical
// Nokai, fuera del Core de ConfÍA (B04 §3.5).

import type { RuntimeMode } from "./runtime-mode.js";

/** Fase de retirada del orquestador legacy. */
export type RetirementPhase = "attached" | "deprecated" | "retired";

/** Fases admitidas, en orden de progresión. */
export const RETIREMENT_PHASES: readonly RetirementPhase[] = [
  "attached",
  "deprecated",
  "retired",
];

/** Predicado puro de pertenencia al conjunto de fases. */
export function isRetirementPhase(value: unknown): value is RetirementPhase {
  return (
    typeof value === "string" && (RETIREMENT_PHASES as readonly string[]).includes(value)
  );
}

/** Modo por defecto recomendado para cada fase. */
export function defaultModeForPhase(phase: RetirementPhase): RuntimeMode {
  return phase === "attached" ? "Legacy" : "Kernel";
}

/** Contrato observable de la fase de retirada. */
export interface RetirementContract {
  readonly phase: RetirementPhase;
  readonly hasLegacyProvider: boolean;
  readonly killSwitchDegradesToKernel: boolean;
  readonly defaultMode: RuntimeMode;
}

/** Contrato de la fase indicada. Función total y pura. */
export function retirementContractOf(phase: RetirementPhase): RetirementContract {
  return {
    phase,
    hasLegacyProvider: phase !== "retired",
    killSwitchDegradesToKernel: phase === "retired",
    defaultMode: defaultModeForPhase(phase),
  };
}