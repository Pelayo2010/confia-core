// Origen: Nokai Project — `src/core/framework/lifecycle.ts` L12-31, L45-54.
// Clasificación: contrato + helper puro.
//
// Divergencia: `assertTransition` (origen L33-39) NO se migra: lanza
// `InvalidStateError`. Pertenece a `runtime` por B04 §3.3 y ADR-004.
// `LIFECYCLE_STATES` de `constants.ts` L14-20 es duplicado literal: no se migra.

/** Estados del ciclo de vida de cualquier elemento componible del Core. */
export type LifecycleState =
  | "registered"
  | "initialized"
  | "started"
  | "stopped"
  | "disposed";

/** Grafo dirigido de transiciones permitidas. Constante inmutable, sin estado. */
export const LIFECYCLE_TRANSITIONS: Readonly<
  Record<LifecycleState, readonly LifecycleState[]>
> = {
  registered: ["initialized", "disposed"],
  initialized: ["started", "disposed"],
  started: ["stopped"],
  stopped: ["started", "disposed"],
  disposed: [],
};

/** Predicado puro: ¿es legal la transición `from → to`? */
export function canTransition(from: LifecycleState, to: LifecycleState): boolean {
  return LIFECYCLE_TRANSITIONS[from].includes(to);
}

/** Nombres de hooks alineados con las transiciones. */
export const LIFECYCLE_HOOKS = ["onInit", "onStart", "onStop", "onDispose"] as const;

/** Nombre de un hook del ciclo de vida. */
export type LifecycleHook = (typeof LIFECYCLE_HOOKS)[number];

/** Contrato opcional que cualquier elemento componible puede implementar. */
export interface Lifecycle {
  onInit?(): void | Promise<void>;
  onStart?(): void | Promise<void>;
  onStop?(): void | Promise<void>;
  onDispose?(): void | Promise<void>;
}