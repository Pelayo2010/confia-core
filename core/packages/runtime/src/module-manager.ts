// Origen: Nokai Project — `src/core/framework/modules/ModuleManager.ts`
// L51-315 (orden topológico L120-185, ciclo de vida L189-277).
// Clasificación: lifecycle runtime + estado mutable encapsulado.
//
// Divergencias:
// - D-R10: `logger`, `metrics` y `EventBus` (origen L20-22, L37-44, L302-314)
//   NO se migran: propiedad de `observability` y `event-bus` (B04 §3.4, §3.5).
//   La emisión de eventos y de telemetría la realiza el consumidor a partir
//   del `Result` devuelto y de los registros de fallo.
// - D-R11: `ModuleDependencyError` y `ModuleLifecycleError` se convierten en
//   `KernelError` con código `KERNEL_MODULE_DEPENDENCY` / `KERNEL_COMPONENT`.
// - Se conserva la regla del origen: un fallo de hook no aborta el flujo
//   global; el módulo queda marcado como fallido y el resto continúa.

import type { Result } from "@pelayo2010/types";
import type {
  KernelError,
  Lifecycle,
  Module,
  ModuleContext,
  ModuleId,
  ModuleManager as ModuleManagerContract,
  ModuleState,
} from "@pelayo2010/kernel";
import { InMemoryModuleRegistry } from "./module-registry.js";
import { checkTransition } from "./lifecycle.js";
import { coreError, err, messageOf, ok } from "./result.js";

type LifecycleHookName = "onInit" | "onStart" | "onStop" | "onDispose";

/** Fallo aislado de un hook de módulo. */
export interface ModuleFailure {
  readonly moduleId: ModuleId;
  readonly hook: string;
  readonly error: KernelError;
}

/** Opciones de construcción del gestor de módulos. */
export interface ModuleManagerOptions {
  readonly registry?: InMemoryModuleRegistry;
  readonly context?: ModuleContext;
}

/** Gestor del ciclo de vida de módulos con orden topológico determinista. */
export class DefaultModuleManager implements ModuleManagerContract {
  readonly registry: InMemoryModuleRegistry;
  private readonly context: ModuleContext;
  private readonly failures = new Map<ModuleId, ModuleFailure>();
  private readonly bound = new Set<ModuleId>();
  private cachedOrder: readonly ModuleId[] | null = null;

  constructor(options: ModuleManagerOptions = {}) {
    this.registry = options.registry ?? new InMemoryModuleRegistry();
    this.context = options.context ?? {};
  }

  /** Registra un módulo e invalida el orden cacheado. */
  register(module: Module): Result<ModuleId, KernelError> {
    const registered = this.registry.register(module);
    if (registered.ok) this.cachedOrder = null;
    return registered;
  }

  /** Fallos aislados acumulados, en orden de aparición. */
  listFailures(): readonly ModuleFailure[] {
    return Array.from(this.failures.values());
  }

  hasFailed(id: ModuleId): boolean {
    return this.failures.has(id);
  }

  /** Orden topológico determinista (Kahn con desempate alfabético). */
  resolveOrder(): Result<readonly ModuleId[], KernelError> {
    if (this.cachedOrder !== null) return ok(this.cachedOrder);

    const records = this.registry.list();
    const known = new Set(records.map((record) => record.descriptor.id));

    for (const record of records) {
      for (const dependency of record.descriptor.dependencies ?? []) {
        if (!known.has(dependency)) {
          return err(
            coreError(
              "KERNEL_MODULE_DEPENDENCY",
              `Module "${record.descriptor.id}" depends on unknown module "${dependency}"`,
              { moduleId: record.descriptor.id, dependency },
            ),
          );
        }
      }
    }

    const indegree = new Map<ModuleId, number>();
    const graph = new Map<ModuleId, ModuleId[]>();
    for (const record of records) {
      indegree.set(record.descriptor.id, 0);
      graph.set(record.descriptor.id, []);
    }
    for (const record of records) {
      for (const dependency of record.descriptor.dependencies ?? []) {
        graph.get(dependency)?.push(record.descriptor.id);
        indegree.set(record.descriptor.id, (indegree.get(record.descriptor.id) ?? 0) + 1);
      }
    }

    const ready: ModuleId[] = [];
    for (const [id, degree] of indegree) if (degree === 0) ready.push(id);
    ready.sort();

    const order: ModuleId[] = [];
    while (ready.length > 0) {
      const id = ready.shift();
      if (id === undefined) break;
      order.push(id);
      const children = graph.get(id) ?? [];
      let unlocked = false;
      for (const child of children) {
        const degree = (indegree.get(child) ?? 0) - 1;
        indegree.set(child, degree);
        if (degree === 0) {
          ready.push(child);
          unlocked = true;
        }
      }
      if (unlocked) ready.sort();
    }

    if (order.length !== records.length) {
      const remaining = records
        .map((record) => record.descriptor.id)
        .filter((id) => !order.includes(id));
      return err(
        coreError(
          "KERNEL_MODULE_DEPENDENCY",
          `Cyclic dependency detected among modules: ${remaining.join(", ")}`,
          { cycle: [...remaining] },
        ),
      );
    }

    this.cachedOrder = order;
    return ok(order);
  }

  async init(): Promise<Result<void, KernelError>> {
    return this.runPhase("onInit", "registered", "initialized", false);
  }

  async start(): Promise<Result<void, KernelError>> {
    const initialized = await this.runPhase("onInit", "registered", "initialized", false);
    if (!initialized.ok) return initialized;
    return this.runPhase("onStart", "initialized", "started", false);
  }

  async stop(): Promise<Result<void, KernelError>> {
    return this.runPhase("onStop", "started", "stopped", true);
  }

  async dispose(): Promise<Result<void, KernelError>> {
    await this.runPhase("onStop", "started", "stopped", true);
    return this.runPhase("onDispose", null, "disposed", true);
  }

  private async runPhase(
    hook: LifecycleHookName,
    from: ModuleState | null,
    to: ModuleState,
    reverse: boolean,
  ): Promise<Result<void, KernelError>> {
    const resolved = this.resolveOrder();
    if (!resolved.ok) return resolved;
    const order = reverse ? [...resolved.value].reverse() : resolved.value;
    for (const id of order) {
      await this.runHook(id, hook, from, to);
    }
    return ok(undefined);
  }

  private async runHook(
    id: ModuleId,
    hook: LifecycleHookName,
    from: ModuleState | null,
    to: ModuleState,
  ): Promise<void> {
    const found = this.registry.get(id);
    if (!found.ok) return;
    const module = found.value;
    const current = this.registry.stateOf(id) ?? "registered";
    if (from !== null && current !== from) return;
    if (current === "disposed") return;

    if (hook === "onInit" && module.bind && !this.bound.has(id)) {
      try {
        module.bind(this.context);
        this.bound.add(id);
      } catch (cause) {
        this.markFailed(id, "bind", cause);
        return;
      }
    }

    const fn = (module as Lifecycle)[hook];
    if (typeof fn === "function") {
      try {
        await fn.call(module);
      } catch (cause) {
        this.markFailed(id, hook, cause);
        return;
      }
    }

    const transition = checkTransition(current, to);
    if (!transition.ok) return;
    this.registry.setState(id, to);
  }

  private markFailed(id: ModuleId, hook: string, cause: unknown): void {
    this.failures.set(id, {
      moduleId: id,
      hook,
      error: coreError(
        "KERNEL_COMPONENT",
        `Module "${id}" failed in ${hook}: ${messageOf(cause)}`,
        { moduleId: id, hook },
      ),
    });
  }
}