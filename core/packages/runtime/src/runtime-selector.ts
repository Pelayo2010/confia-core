// Origen: Nokai Project — `src/core/runtime/RuntimeSelector.ts` L18-128.
// Clasificación: runtime state (kill switch) + decisión pura.
//
// Divergencia D-R3: el origen depende de `FeatureFlagStore` (ADR-009) y de
// `MigrationHealthAggregator`. B04 §3.5 excluye ambos del Core (vertical de
// migración / `metrics`). Se sustituyen por dos funciones inyectadas sin
// dependencia: `readMode`/`writeMode` (preferencia declarada) y `healthBlocked`
// (puerta de salud evaluada por el consumidor). La lógica de decisión —orden de
// precedencia, degradaciones y razones— se conserva íntegra.

import type { Timestamp } from "@pelayo2010/types";
import type { RuntimeDecision, RuntimeDecisionSource } from "./runtime-decision.js";
import type { RuntimeMode } from "./runtime-mode.js";

/** Clave canónica de la preferencia global de modo. */
export const RUNTIME_SELECTOR_KEY = "runtime.global";

/** Opciones de construcción del selector. Todas las dependencias son funciones. */
export interface RuntimeSelectorOptions {
  /** Preferencia declarada de modo. `undefined` ⇒ usar `defaultMode`. */
  readonly readMode?: () => RuntimeMode | undefined;
  /** Persistencia de la preferencia cuando el operador fija el modo. */
  readonly writeMode?: (mode: RuntimeMode) => void;
  /** Puerta de salud: `true` bloquea la promoción y degrada a Legacy. */
  readonly healthBlocked?: () => boolean;
  readonly defaultMode?: RuntimeMode;
  readonly clock?: () => Timestamp;
  readonly kernelAvailable?: () => boolean;
  readonly legacyAvailable?: () => boolean;
}

/** Detalle observable del kill switch. */
export interface KillSwitchDetails {
  readonly active: boolean;
  readonly reason: string;
}

/**
 * Selector del modo de runtime. Único estado mutable: el kill switch,
 * encapsulado en la instancia. No ejecuta providers ni produce side-effects.
 */
export class RuntimeSelector {
  private readonly readMode: () => RuntimeMode | undefined;
  private readonly writeMode: (mode: RuntimeMode) => void;
  private readonly healthBlocked: () => boolean;
  private readonly defaultMode: RuntimeMode;
  private readonly clock: () => Timestamp;
  private readonly kernelAvailable: () => boolean;
  private readonly legacyAvailable: () => boolean;

  private killSwitchActive = false;
  private killSwitchReason = "";

  constructor(options: RuntimeSelectorOptions = {}) {
    this.readMode = options.readMode ?? (() => undefined);
    this.writeMode = options.writeMode ?? (() => undefined);
    this.healthBlocked = options.healthBlocked ?? (() => false);
    this.defaultMode = options.defaultMode ?? "Legacy";
    this.clock = options.clock ?? (() => Date.now() as Timestamp);
    this.kernelAvailable = options.kernelAvailable ?? (() => true);
    this.legacyAvailable = options.legacyAvailable ?? (() => true);
  }

  isKillSwitchActive(): boolean {
    return this.killSwitchActive;
  }

  killSwitchDetails(): KillSwitchDetails {
    return { active: this.killSwitchActive, reason: this.killSwitchReason };
  }

  engageKillSwitch(reason: string): void {
    this.killSwitchActive = true;
    this.killSwitchReason = reason.slice(0, 256) || "unspecified";
  }

  releaseKillSwitch(): void {
    this.killSwitchActive = false;
    this.killSwitchReason = "";
  }

  /** Fija explícitamente la preferencia de modo. */
  setMode(mode: RuntimeMode): void {
    this.writeMode(mode);
  }

  /** Decide el modo aplicable. Sin side-effects más allá de leer el reloj. */
  decide(): RuntimeDecision {
    const at = this.clock();

    if (this.killSwitchActive) {
      // Si el legacy fue retirado, el kill switch degrada a Kernel en lugar de
      // forzar un Legacy inexistente (origen L81-88).
      if (!this.legacyAvailable() && this.kernelAvailable()) {
        return this.build(
          "Kernel",
          "kill_switch",
          `kill switch (degraded, legacy retired): ${this.killSwitchReason}`,
          at,
        );
      }
      return this.build("Legacy", "kill_switch", `kill switch: ${this.killSwitchReason}`, at);
    }

    if (this.healthBlocked()) {
      return this.build("Legacy", "health_blocked", "migration health blocked", at);
    }

    const declared = this.readMode();
    const preferred: RuntimeMode = declared ?? this.defaultMode;

    if (preferred !== "Legacy" && !this.kernelAvailable()) {
      return this.build("Legacy", "kernel_unavailable", "kernel provider unavailable", at);
    }
    if (preferred !== "Kernel" && !this.legacyAvailable()) {
      if (this.kernelAvailable()) {
        return this.build(
          "Kernel",
          "legacy_unavailable",
          "legacy provider unavailable, forced kernel",
          at,
        );
      }
      return this.build(
        "Legacy",
        "legacy_unavailable",
        "legacy provider unavailable and no kernel",
        at,
      );
    }

    const source: RuntimeDecisionSource = declared ? "mode_source" : "default";
    return this.build(
      preferred,
      source,
      declared ? `mode=${declared}` : `default=${this.defaultMode}`,
      at,
    );
  }

  private build(
    mode: RuntimeMode,
    source: RuntimeDecisionSource,
    reason: string,
    at: Timestamp,
  ): RuntimeDecision {
    return { mode, source, reason, killSwitchActive: this.killSwitchActive, at };
  }
}