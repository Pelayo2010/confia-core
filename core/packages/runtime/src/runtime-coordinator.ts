// Origen: Nokai Project — `src/core/runtime/RuntimeCoordinator.ts` L31-326.
// Clasificación: runtime state + lifecycle runtime (orquestador de ejecución).
//
// Divergencias:
// - D-R15: `MetricsSink` y todas las llamadas `count`/`hist` (origen L20,
//   L29, L320-325) NO se migran: `observability` (B04 §3.4).
// - D-R16: `RuntimeHealth` y sus snapshots (origen L26, L93-100, L118-139)
//   NO se migran: B04 A-2 los asigna a `observability`. El coordinador expone
//   `providerStates()`, que es su estado interno de ejecución, no diagnóstico;
//   `observability` derivará la salud a partir de él.
// - D-R17: `MigrationHealthAggregator` (origen L27, L49) NO se migra: fuera del
//   Core (B04 §3.5). La puerta de salud llega al selector como función.
// - D-R18: los `throw` de validación de kind (L73-78) y de `ensureAlive`
//   (L307) se devuelven como `Result` (ADR-004).

import type { Result, Timestamp } from "@pelayo2010/types";
import type { RuntimeDecision } from "./runtime-decision.js";
import type { RuntimeError } from "./errors.js";
import type { RuntimeMode } from "./runtime-mode.js";
import type { RuntimeProvider, RuntimeStop } from "./runtime-provider.js";
import type { RuntimeState } from "./runtime-lifecycle.js";
import { RuntimeSelector, type RuntimeSelectorOptions } from "./runtime-selector.js";
import { checkRuntimeTransition } from "./runtime-lifecycle.js";
import { coreError, err, messageOf, ok } from "./result.js";
import { runtimeContractOf } from "./runtime-mode.js";

interface ProviderSlot {
  readonly provider: RuntimeProvider;
  state: RuntimeState;
  stop: RuntimeStop | null;
  lastError: string | null;
}

/** Estado de ejecución observable de un proveedor. */
export interface RuntimeProviderState {
  readonly id: string;
  readonly kind: RuntimeProvider["kind"];
  readonly state: RuntimeState;
  readonly lastError: string | null;
}

/** Opciones del coordinador. El proveedor legacy es opcional (fase retirada). */
export interface RuntimeCoordinatorOptions {
  readonly legacy?: RuntimeProvider;
  readonly kernel: RuntimeProvider;
  readonly selectorOptions?: Omit<
    RuntimeSelectorOptions,
    "kernelAvailable" | "legacyAvailable"
  >;
  readonly clock?: () => Timestamp;
}

/** Informe de la aplicación de una decisión. */
export interface RuntimeApplyReport {
  readonly decision: RuntimeDecision;
  readonly appliedMode: RuntimeMode;
  readonly started: readonly string[];
  readonly stopped: readonly string[];
  readonly initErrors: readonly RuntimeError[];
}

/**
 * Orquestador único del runtime. Concentra todo el estado mutable de ejecución
 * (modo activo, slots de proveedor, disposición) dentro de la instancia.
 */
export class RuntimeCoordinator {
  readonly selector: RuntimeSelector;
  private readonly slots: { legacy: ProviderSlot | null; kernel: ProviderSlot };
  private activeMode: RuntimeMode | null = null;
  private initFailures = 0;
  private disposed = false;
  private running = false;

  private constructor(options: RuntimeCoordinatorOptions) {
    this.slots = {
      legacy: options.legacy
        ? { provider: options.legacy, state: "stopped", stop: null, lastError: null }
        : null,
      kernel: { provider: options.kernel, state: "stopped", stop: null, lastError: null },
    };
    this.selector = new RuntimeSelector({
      ...(options.selectorOptions ?? {}),
      kernelAvailable: () => this.isAvailable("kernel"),
      legacyAvailable: () => this.isAvailable("legacy"),
    });
  }

  /** Factoría con validación estructural de los proveedores (ADR-004). */
  static create(
    options: RuntimeCoordinatorOptions,
  ): Result<RuntimeCoordinator, RuntimeError> {
    if (options.legacy && options.legacy.kind !== "legacy") {
      return err(
        coreError(
          "RUNTIME_INVALID_ARGUMENT",
          'RuntimeCoordinator: el proveedor legacy debe declarar kind="legacy"',
        ),
      );
    }
    if (options.kernel.kind !== "kernel") {
      return err(
        coreError(
          "RUNTIME_INVALID_ARGUMENT",
          'RuntimeCoordinator: el proveedor kernel debe declarar kind="kernel"',
        ),
      );
    }
    return ok(new RuntimeCoordinator(options));
  }

  isRunning(): boolean {
    return this.running;
  }

  isDisposed(): boolean {
    return this.disposed;
  }

  currentMode(): RuntimeMode | null {
    return this.activeMode;
  }

  /** Número acumulado de fallos de arranque de proveedores. */
  failureCount(): number {
    return this.initFailures;
  }

  /** Estado de ejecución de cada proveedor registrado. */
  providerStates(): readonly RuntimeProviderState[] {
    const items: RuntimeProviderState[] = [];
    if (this.slots.legacy) items.push(snapshotOf(this.slots.legacy));
    items.push(snapshotOf(this.slots.kernel));
    return items;
  }

  /** Arranque inicial: decide y aplica el modo resultante. Idempotente. */
  async start(): Promise<Result<RuntimeApplyReport, RuntimeError>> {
    const alive = this.ensureAlive();
    if (!alive.ok) return alive;
    if (this.running) {
      const decision = this.selector.decide();
      return ok({
        decision,
        appliedMode: this.activeMode ?? decision.mode,
        started: [],
        stopped: [],
        initErrors: [],
      });
    }
    this.running = true;
    return ok(await this.applyDecision(this.selector.decide()));
  }

  /** Fija el modo explícitamente, reintenta los slots fallidos y aplica. */
  async setMode(mode: RuntimeMode): Promise<Result<RuntimeApplyReport, RuntimeError>> {
    const alive = this.ensureAlive();
    if (!alive.ok) return alive;
    this.selector.setMode(mode);
    this.resetFailedSlots();
    return ok(await this.applyDecision(this.selector.decide()));
  }

  /** Kill switch: degrada de inmediato y detiene lo que proceda. */
  async killSwitch(reason: string): Promise<Result<RuntimeApplyReport, RuntimeError>> {
    const alive = this.ensureAlive();
    if (!alive.ok) return alive;
    this.selector.engageKillSwitch(reason);
    return ok(await this.applyDecision(this.selector.decide()));
  }

  async clearKillSwitch(): Promise<Result<RuntimeApplyReport, RuntimeError>> {
    const alive = this.ensureAlive();
    if (!alive.ok) return alive;
    this.selector.releaseKillSwitch();
    return ok(await this.applyDecision(this.selector.decide()));
  }

  /** Re-evalúa la decisión sin cambios explícitos. */
  async reconcile(): Promise<Result<RuntimeApplyReport, RuntimeError>> {
    const alive = this.ensureAlive();
    if (!alive.ok) return alive;
    return ok(await this.applyDecision(this.selector.decide()));
  }

  /** Libera todos los proveedores activos. Idempotente. */
  async dispose(): Promise<void> {
    if (this.disposed) return;
    this.disposed = true;
    this.running = false;
    if (this.slots.legacy) await this.stopSlot(this.slots.legacy);
    await this.stopSlot(this.slots.kernel);
    this.activeMode = null;
  }

  private isAvailable(kind: "legacy" | "kernel"): boolean {
    const slot = this.slots[kind];
    if (!slot) return false;
    if (slot.provider.isAvailable && !slot.provider.isAvailable()) return false;
    return slot.state !== "failed";
  }

  private async applyDecision(decision: RuntimeDecision): Promise<RuntimeApplyReport> {
    const started: string[] = [];
    const stopped: string[] = [];
    const initErrors: RuntimeError[] = [];
    const contract = runtimeContractOf(decision.mode);

    if (this.slots.legacy) {
      if (contract.runsLegacy) {
        if (this.slots.legacy.state !== "started") {
          const failure = await this.startSlot(this.slots.legacy);
          if (failure) initErrors.push(failure);
          else started.push(this.slots.legacy.provider.id);
        }
      } else if (this.slots.legacy.state === "started") {
        await this.stopSlot(this.slots.legacy);
        stopped.push(this.slots.legacy.provider.id);
      }
    }

    if (contract.runsKernel) {
      if (this.slots.kernel.state !== "started") {
        const failure = await this.startSlot(this.slots.kernel);
        if (failure) initErrors.push(failure);
        else started.push(this.slots.kernel.provider.id);
      }
    } else if (this.slots.kernel.state === "started") {
      await this.stopSlot(this.slots.kernel);
      stopped.push(this.slots.kernel.provider.id);
    }

    this.activeMode = decision.mode;
    this.initFailures += initErrors.length;

    return { decision, appliedMode: decision.mode, started, stopped, initErrors };
  }

  private async startSlot(slot: ProviderSlot): Promise<RuntimeError | null> {
    const starting = checkRuntimeTransition(slot.state, "starting");
    if (!starting.ok) {
      slot.lastError = starting.error.message;
      return starting.error;
    }
    slot.state = "starting";
    try {
      slot.stop = await slot.provider.start();
      slot.state = "started";
      slot.lastError = null;
      return null;
    } catch (cause) {
      slot.state = "failed";
      slot.lastError = messageOf(cause);
      return coreError(
        "RUNTIME_PROVIDER_START_FAILED",
        `provider "${slot.provider.id}" start() failed: ${slot.lastError}`,
        { providerId: slot.provider.id, kind: slot.provider.kind },
      );
    }
  }

  private async stopSlot(slot: ProviderSlot): Promise<void> {
    if (slot.state !== "started" && slot.state !== "failed") return;
    if (!slot.stop) {
      slot.state = "stopped";
      return;
    }
    try {
      if (slot.state === "started") slot.state = "stopping";
      await slot.stop();
      slot.state = "stopped";
      slot.stop = null;
    } catch (cause) {
      slot.state = "failed";
      slot.lastError = messageOf(cause);
    }
  }

  private ensureAlive(): Result<void, RuntimeError> {
    return this.disposed
      ? err(coreError("RUNTIME_DISPOSED", "RuntimeCoordinator: dispose() ya ejecutado"))
      : ok(undefined);
  }

  private resetFailedSlots(): void {
    for (const slot of [this.slots.legacy, this.slots.kernel]) {
      if (slot && slot.state === "failed") {
        slot.state = "stopped";
        slot.stop = null;
      }
    }
  }
}

function snapshotOf(slot: ProviderSlot): RuntimeProviderState {
  return {
    id: slot.provider.id,
    kind: slot.provider.kind,
    state: slot.state,
    lastError: slot.lastError,
  };
}