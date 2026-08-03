// Origen: Nokai Project — `src/core/runtime/RuntimeMode.ts` L15-26, L58-75.
// Clasificación: otro (vocabulario de ejecución) + helper puro.
//
// Divergencia D-R1: `runtimeModeToFlag`, `flagToRuntimeMode` y
// `runtimeModeToExecutionMode` (L28-56) NO se migran: dependen de
// `migration/FeatureFlag` y `migration/ExecutionMode`, que B04 §3.5 sitúa
// fuera del Core de ConfÍA (dominio de migración de la vertical).
// Divergencia D-R2: `runtimeContractOf` era total salvo entrada inválida, donde
// lanzaba; con el tipo cerrado `RuntimeMode` la búsqueda es total y no lanza.

/** Modo de ejecución global del runtime. */
export type RuntimeMode = "Legacy" | "Shadow" | "Compare" | "Kernel";

/** Modos admitidos, en orden canónico. */
export const RUNTIME_MODES: readonly RuntimeMode[] = [
  "Legacy",
  "Shadow",
  "Compare",
  "Kernel",
];

/** Predicado puro de pertenencia al conjunto de modos. */
export function isRuntimeMode(value: unknown): value is RuntimeMode {
  return typeof value === "string" && (RUNTIME_MODES as readonly string[]).includes(value);
}

/** Contrato observable de un modo: qué orquestadores ejecuta. */
export interface RuntimeModeContract {
  readonly mode: RuntimeMode;
  readonly runsLegacy: boolean;
  readonly runsKernel: boolean;
}

const CONTRACTS: Readonly<Record<RuntimeMode, RuntimeModeContract>> = {
  Legacy: { mode: "Legacy", runsLegacy: true, runsKernel: false },
  Shadow: { mode: "Shadow", runsLegacy: true, runsKernel: true },
  Compare: { mode: "Compare", runsLegacy: true, runsKernel: true },
  Kernel: { mode: "Kernel", runsLegacy: false, runsKernel: true },
};

/** Contrato del modo indicado. Función total y pura. */
export function runtimeContractOf(mode: RuntimeMode): RuntimeModeContract {
  return CONTRACTS[mode];
}