// @pelayo2010/kernel — superficie pública del paquete (Nivel 4 del bootstrap).
//
// Composición del Core: contratos del grafo de composición, ciclo de vida como
// contrato y helpers puros de identidad de versión (B04 §3.2).
// Dependencia permitida y única: `@pelayo2010/types`.
// Cero inicialización, cero estado mutable, cero telemetría, cero validación.

export type {
  LifecycleState,
  LifecycleHook,
  Lifecycle,
} from "./lifecycle.js";
export { LIFECYCLE_TRANSITIONS, LIFECYCLE_HOOKS, canTransition } from "./lifecycle.js";

export type { SemVer } from "./version.js";
export { isStable, compareSemVer } from "./version.js";

export type { KernelErrorCode, KernelError } from "./errors.js";

export type {
  CapabilityId,
  CapabilityVersion,
  CapabilityKey,
  CapabilityDescriptor,
  CapabilityProvider,
  Capability,
  RegisterOptions,
  CapabilityRegistry,
  CapabilityResolver,
} from "./capability.js";
export { toCapabilityKey } from "./capability.js";

export type {
  KernelId,
  ComponentId,
  KernelState,
  KernelComponentDescriptor,
  KernelComponent,
  KernelComponentRecord,
  KernelContext,
  KernelOptions,
  Kernel,
} from "./kernel.js";

export type {
  ModuleId,
  ModuleDescriptor,
  ModuleContext,
  Module,
  ModuleState,
  ModuleRecord,
  ModuleRegistry,
  ModuleManager,
} from "./module.js";

export type { KernelBuilder } from "./builder.js";
