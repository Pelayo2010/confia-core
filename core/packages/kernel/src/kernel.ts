// Origen: Nokai Project — `src/core/framework/kernel/types.ts` L17-58
// y `kernel/Kernel.ts` L47-217 (superficie pública del orquestador).
// Clasificación: contrato.
//
// Divergencias:
// - D-K4: `KernelContext.logger` y `KernelContext.metrics` (origen L44, L48)
//   NO se migran: son telemetría, propiedad de `observability` (B04 §3.4) y
//   dependencia no permitida en este nivel. El contexto queda estructural.
// - D-K5: la clase `Kernel` se migra como interfaz `Kernel`: el registro con
//   estado mutable y los `throw` (L90-107, L165-183) pertenecen a `runtime`.
//   Las operaciones devuelven `Result` (ADR-004).

import type { Branded, Result } from "@pelayo2010/types";
import type { CapabilityRegistry, CapabilityResolver } from "./capability.js";
import type { KernelError } from "./errors.js";
import type { Lifecycle, LifecycleState } from "./lifecycle.js";
import type { SemVer } from "./version.js";

/** Identificador de una instancia de Kernel. */
export type KernelId = Branded<string, "KernelId">;

/** Identificador de un componente registrado en el Kernel. */
export type ComponentId = Branded<string, "ComponentId">;

/** Estado global del Kernel (subconjunto del ciclo estándar). */
export type KernelState = LifecycleState;

/** Metadatos declarativos de un componente. */
export interface KernelComponentDescriptor {
  readonly id: ComponentId;
  readonly title?: string;
}

/** Componente registrable en el Kernel. Opcionalmente implementa `Lifecycle`. */
export interface KernelComponent extends Lifecycle {
  readonly descriptor: KernelComponentDescriptor;
  bind?(context: KernelContext): void;
}

/**
 * Contexto inmutable expuesto a los componentes durante `bind()`.
 * No expone el propio Kernel, para evitar reentrancia descontrolada.
 */
export interface KernelContext {
  readonly kernelId: KernelId;
  readonly version: SemVer;
  readonly capabilities: CapabilityRegistry;
  readonly resolver: CapabilityResolver;
}

/** Opciones estructurales de composición del Kernel. */
export interface KernelOptions {
  readonly id?: KernelId;
  readonly version?: SemVer;
  readonly capabilities?: CapabilityRegistry;
}

/** Instantánea inmutable de un componente registrado. */
export interface KernelComponentRecord {
  readonly descriptor: KernelComponentDescriptor;
  readonly state: KernelState;
}

/** Contrato del orquestador determinista del grafo de composición. */
export interface Kernel {
  readonly id: KernelId;
  readonly state: KernelState;
  readonly capabilities: CapabilityRegistry;
  readonly resolver: CapabilityResolver;
  context(): KernelContext;
  registerComponent(component: KernelComponent): Result<ComponentId, KernelError>;
  components(): readonly KernelComponentRecord[];
  init(): Promise<Result<void, KernelError>>;
  start(): Promise<Result<void, KernelError>>;
  stop(): Promise<Result<void, KernelError>>;
  dispose(): Promise<Result<void, KernelError>>;
}