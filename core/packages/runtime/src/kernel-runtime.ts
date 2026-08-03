// Origen: Nokai Project — `src/core/framework/kernel/Kernel.ts` L41-217
// (clase `Kernel`, `coerceVersion`) y `kernel/KernelBuilder.ts` L12-54
// (builder con estado y `createKernel`).
// Clasificación: runtime state + factory + lifecycle runtime.
//
// Divergencias:
// - D-R12: `logger` y `metrics` (origen L50, L53, L65, L68, L110, L164-171,
//   L199-209) NO se migran: `observability` (B04 §3.4).
// - D-R13: todas las excepciones (`KernelValidationError`, `KernelStateError`,
//   `KernelDuplicateComponentError`, `KernelComponentError`) se devuelven como
//   `Result<…, KernelError>` (ADR-004).
// - D-R14: `coerceVersion` aceptaba `string`; aquí `KernelOptions.version` es
//   `SemVer` y el defecto se obtiene con `parseSemVer(RUNTIME_VERSION)`.

import type { Result } from "@pelayo2010/types";
import type {
  Capability,
  ComponentId,
  Kernel,
  KernelBuilder,
  KernelComponent,
  KernelComponentRecord,
  KernelContext,
  KernelError,
  KernelId,
  KernelOptions,
  KernelState,
  RegisterOptions,
  SemVer,
} from "@pelayo2010/kernel";
import {
  DefaultCapabilityResolver,
  InMemoryCapabilityRegistry,
} from "./capability-registry.js";
import { RUNTIME_VERSION } from "./constants.js";
import { checkTransition } from "./lifecycle.js";
import { coreError, err, messageOf, ok } from "./result.js";
import { parseSemVer } from "./version.js";

const FALLBACK_VERSION: SemVer = { major: 0, minor: 0, patch: 0, prerelease: [], raw: "0.0.0" };

function defaultVersion(): SemVer {
  const parsed = parseSemVer(RUNTIME_VERSION);
  return parsed.ok ? parsed.value : FALLBACK_VERSION;
}

/** Kernel ejecutable: estado mutable y orquestación real de hooks. */
export class CoreKernel implements Kernel {
  readonly id: KernelId;
  readonly version: SemVer;
  readonly capabilities: InMemoryCapabilityRegistry;
  readonly resolver: DefaultCapabilityResolver;

  private currentState: KernelState = "registered";
  private readonly registered = new Map<ComponentId, KernelComponent>();
  /** Preserva el orden de registro para hooks deterministas. */
  private readonly order: ComponentId[] = [];

  constructor(options: KernelOptions = {}) {
    this.id = options.id ?? ("confia-core-kernel" as KernelId);
    this.version = options.version ?? defaultVersion();
    this.capabilities =
      options.capabilities instanceof InMemoryCapabilityRegistry
        ? options.capabilities
        : new InMemoryCapabilityRegistry();
    this.resolver = new DefaultCapabilityResolver(this.capabilities);
  }

  get state(): KernelState {
    return this.currentState;
  }

  context(): KernelContext {
    return {
      kernelId: this.id,
      version: this.version,
      capabilities: this.capabilities,
      resolver: this.resolver,
    };
  }

  registerComponent(component: KernelComponent): Result<ComponentId, KernelError> {
    const id = component.descriptor.id;
    if (this.currentState === "started" || this.currentState === "disposed") {
      return err(
        coreError(
          "KERNEL_STATE",
          `cannot register component "${id}" while kernel is "${this.currentState}"`,
          { componentId: id, state: this.currentState },
        ),
      );
    }
    if (this.registered.has(id)) {
      return err(
        coreError("KERNEL_DUPLICATE_COMPONENT", `component "${id}" already registered`, {
          componentId: id,
        }),
      );
    }
    this.registered.set(id, component);
    this.order.push(id);
    return ok(id);
  }

  components(): readonly KernelComponentRecord[] {
    return this.listComponents().map((component) => ({
      descriptor: component.descriptor,
      state: this.currentState,
    }));
  }

  async init(): Promise<Result<void, KernelError>> {
    const transition = this.transition("initialized");
    if (!transition.ok) return transition;
    const context = this.context();
    for (const component of this.listComponents()) {
      const bound = this.safeBind(component, context);
      if (!bound.ok) return bound;
    }
    return this.runHook("onInit", false);
  }

  async start(): Promise<Result<void, KernelError>> {
    if (this.currentState === "registered") {
      const initialized = await this.init();
      if (!initialized.ok) return initialized;
    }
    const transition = this.transition("started");
    if (!transition.ok) return transition;
    return this.runHook("onStart", false);
  }

  async stop(): Promise<Result<void, KernelError>> {
    const transition = this.transition("stopped");
    if (!transition.ok) return transition;
    return this.runHook("onStop", true);
  }

  async dispose(): Promise<Result<void, KernelError>> {
    if (this.currentState === "started") {
      const stopped = await this.stop();
      if (!stopped.ok) return stopped;
    }
    const transition = this.transition("disposed");
    if (!transition.ok) return transition;
    const disposed = await this.runHook("onDispose", true);
    this.registered.clear();
    this.order.length = 0;
    return disposed;
  }

  private listComponents(): readonly KernelComponent[] {
    const out: KernelComponent[] = [];
    for (const id of this.order) {
      const component = this.registered.get(id);
      if (component !== undefined) out.push(component);
    }
    return out;
  }

  private transition(to: KernelState): Result<void, KernelError> {
    const from = this.currentState;
    const checked = checkTransition(from, to);
    if (!checked.ok) {
      return err(
        coreError("KERNEL_STATE", `illegal kernel transition ${from} -> ${to}`, {
          from,
          to,
        }),
      );
    }
    this.currentState = to;
    return ok(undefined);
  }

  private safeBind(
    component: KernelComponent,
    context: KernelContext,
  ): Result<void, KernelError> {
    if (typeof component.bind !== "function") return ok(undefined);
    try {
      component.bind(context);
      return ok(undefined);
    } catch (cause) {
      return err(
        coreError(
          "KERNEL_COMPONENT",
          `component "${component.descriptor.id}" bind() failed`,
          { componentId: component.descriptor.id, cause: messageOf(cause) },
        ),
      );
    }
  }

  private async runHook(
    hook: "onInit" | "onStart" | "onStop" | "onDispose",
    reverse: boolean,
  ): Promise<Result<void, KernelError>> {
    const list = this.listComponents();
    const ordered = reverse ? [...list].reverse() : list;
    for (const component of ordered) {
      const fn = component[hook];
      if (typeof fn !== "function") continue;
      try {
        await fn.call(component);
      } catch (cause) {
        return err(
          coreError(
            "KERNEL_COMPONENT",
            `component "${component.descriptor.id}" ${hook}() failed`,
            { componentId: component.descriptor.id, hook, cause: messageOf(cause) },
          ),
        );
      }
    }
    return ok(undefined);
  }
}

/** Builder con estado: acumula y construye. Uso único, sin arrancar nada. */
export class CoreKernelBuilder implements KernelBuilder {
  private readonly pendingComponents: KernelComponent[] = [];
  private readonly pendingCapabilities: Array<{
    readonly capability: Capability<never, unknown>;
    readonly options?: RegisterOptions;
  }> = [];
  private built = false;

  constructor(private readonly options: KernelOptions = {}) {}

  withComponent(component: KernelComponent): KernelBuilder {
    this.pendingComponents.push(component);
    return this;
  }

  withCapability<TInput, TOutput>(
    capability: Capability<TInput, TOutput>,
    options?: RegisterOptions,
  ): KernelBuilder {
    this.pendingCapabilities.push({
      capability: capability as unknown as Capability<never, unknown>,
      options,
    });
    return this;
  }

  build(): Result<Kernel, KernelError> {
    if (this.built) {
      return err(
        coreError("KERNEL_STATE", "KernelBuilder ya fue construido (uso único)"),
      );
    }
    this.built = true;
    const kernel = new CoreKernel(this.options);
    for (const { capability, options } of this.pendingCapabilities) {
      const registered = kernel.capabilities.register(capability, options);
      if (!registered.ok) return registered;
    }
    for (const component of this.pendingComponents) {
      const registered = kernel.registerComponent(component);
      if (!registered.ok) return registered;
    }
    return ok(kernel);
  }
}

/** Factoría canónica de un Kernel ejecutable. */
export function createKernel(options?: KernelOptions): CoreKernel {
  return new CoreKernel(options);
}

/** Factoría del builder con estado. */
export function kernelBuilder(options?: KernelOptions): CoreKernelBuilder {
  return new CoreKernelBuilder(options);
}