// Origen: Nokai Project — `src/core/framework/modules/types.ts` L22-54 y
// `modules/ModuleRegistry.ts`, `modules/ModuleManager.ts` (orden topológico).
// Clasificación: contrato.
//
// Divergencias:
// - D-K6: `ModuleContext.logger`, `.events` y `.metrics` (origen L34, L37, L39)
//   NO se migran: pertenecen a `observability` y `event-bus` (B04 §3.4, §3.5).
// - D-K7: `ModuleRegistry` y `ModuleManager` se migran como interfaces; su
//   implementación con estado mutable y `throw` pertenece a `runtime`.

import type { Branded, Result } from "@pelayo2010/types";
import type { CapabilityRegistry, CapabilityResolver } from "./capability.js";
import type { KernelError } from "./errors.js";
import type { Lifecycle, LifecycleState } from "./lifecycle.js";
import type { SemVer } from "./version.js";

/** Identificador de un módulo. */
export type ModuleId = Branded<string, "ModuleId">;

/** Metadatos declarativos de un módulo, con sus dependencias explícitas. */
export interface ModuleDescriptor {
  readonly id: ModuleId;
  readonly version: SemVer;
  readonly title?: string;
  /** Módulos que deben estar inicializados y arrancados antes que éste. */
  readonly dependencies?: readonly ModuleId[];
}

/** Contexto inmutable expuesto a los módulos durante `bind()`. */
export interface ModuleContext {
  readonly capabilities?: CapabilityRegistry;
  readonly resolver?: CapabilityResolver;
}

/** Contrato de un módulo. Todos los hooks son opcionales. */
export interface Module extends Lifecycle {
  readonly descriptor: ModuleDescriptor;
  bind?(context: ModuleContext): void;
}

/** Estado de un módulo. */
export type ModuleState = LifecycleState;

/** Instantánea inmutable del estado de un módulo. */
export interface ModuleRecord {
  readonly descriptor: ModuleDescriptor;
  readonly state: ModuleState;
}

/** Contrato del registro de módulos. */
export interface ModuleRegistry {
  register(module: Module): Result<ModuleId, KernelError>;
  has(id: ModuleId): boolean;
  list(): readonly ModuleRecord[];
}

/** Contrato de ordenación topológica y coordinación del grafo de módulos. */
export interface ModuleManager {
  readonly registry: ModuleRegistry;
  /** Orden topológico determinista de los módulos registrados. */
  resolveOrder(): Result<readonly ModuleId[], KernelError>;
  init(): Promise<Result<void, KernelError>>;
  start(): Promise<Result<void, KernelError>>;
  stop(): Promise<Result<void, KernelError>>;
  dispose(): Promise<Result<void, KernelError>>;
}