// @pelayo2010/runtime — superficie pública del paquete (Nivel 4 del bootstrap).
//
// Ejecución del Core (B04 §3.3): creación del Kernel, estado de ejecución,
// registries internos, ciclo de vida runtime, validación de transiciones y
// factorías. Dependencias permitidas y usadas: `@pelayo2010/types`,
// `@pelayo2010/kernel`, `@pelayo2010/config`.
// Cero observabilidad, métricas, logging, tracing, adapters ni infraestructura.

export type { RuntimeErrorCode, RuntimeError } from "./errors.js";
export { ok, err, isOk, isErr, coreError, messageOf } from "./result.js";
export { RUNTIME_NAME, RUNTIME_VERSION } from "./constants.js";

export {
  isNonEmptyString,
  isFiniteNumber,
  isPlainObject,
  requireNonEmptyString,
  requireFiniteNumber,
  createBrand,
} from "./guards.js";

export { isValidSemVer, parseSemVer } from "./version.js";
export { checkTransition } from "./lifecycle.js";

export type { RuntimeState } from "./runtime-lifecycle.js";
export {
  RUNTIME_TRANSITIONS,
  canRuntimeTransition,
  checkRuntimeTransition,
} from "./runtime-lifecycle.js";

export type { RuntimeMode, RuntimeModeContract } from "./runtime-mode.js";
export { RUNTIME_MODES, isRuntimeMode, runtimeContractOf } from "./runtime-mode.js";

export type { RuntimeDecision, RuntimeDecisionSource } from "./runtime-decision.js";
export type {
  RuntimeSelectorOptions,
  KillSwitchDetails,
} from "./runtime-selector.js";
export { RuntimeSelector, RUNTIME_SELECTOR_KEY } from "./runtime-selector.js";

export type {
  RuntimeProvider,
  RuntimeProviderKind,
  RuntimeStop,
} from "./runtime-provider.js";

export type {
  RuntimeCoordinatorOptions,
  RuntimeApplyReport,
  RuntimeProviderState,
} from "./runtime-coordinator.js";
export { RuntimeCoordinator } from "./runtime-coordinator.js";

export type { RetirementPhase, RetirementContract } from "./legacy-retirement.js";
export {
  RETIREMENT_PHASES,
  isRetirementPhase,
  defaultModeForPhase,
  retirementContractOf,
} from "./legacy-retirement.js";

export {
  InMemoryCapabilityRegistry,
  DefaultCapabilityResolver,
} from "./capability-registry.js";
export { InMemoryModuleRegistry } from "./module-registry.js";
export type { ModuleManagerOptions, ModuleFailure } from "./module-manager.js";
export { DefaultModuleManager } from "./module-manager.js";

export {
  CoreKernel,
  CoreKernelBuilder,
  createKernel,
  kernelBuilder,
} from "./kernel-runtime.js";

export { KEY_PATTERN, isConfigKey, ConfigSchemaBuilder, defineConfigSchema } from "./config-schema-builder.js";
export type { ConfigValueValidator } from "./config-store.js";
export { ConfigStore, staticSource, whitelistSource } from "./config-store.js";
export { ConfigBuilder, createConfig } from "./config-builder.js";
