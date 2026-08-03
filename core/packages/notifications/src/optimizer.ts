// Origen: Nokai Project — `src/core/notifications/realtimeOptimizer.ts` (íntegro).
// Clasificación: servicio de dominio puro (dedup, throttle, cap y merge).
//
// Divergencia D-N4: el origen mantiene TODO el estado en singletons de módulo
// (`dedup`, `lastFiredByKey`, `pendingByKey`, `lastDeliveryByUser`, `stats`,
// `OPTIMIZER_CONFIG` mutable, `debugPort`) y llama a `Date.now()`. Aquí el
// estado es un valor explícito creado por `createOptimizerState`, el instante
// llega por parámetro y la configuración es inmutable. Se eliminan
// `patchOptimizerConfig`, `setOptimizerDebugPort` y `_resetOptimizerForTests`:
// eran mutación de estado global (mismo criterio que D-V4/D-V6 e I-09).

import type { NotificationDebugPort } from "./ports.js";
import type { NotificationSourceMessage, NotificationTier } from "./types.js";
import { classifyPriority } from "./routing.js";

/** Parámetros de optimización. Inmutables. */
export interface OptimizerConfig {
  /** Como máximo una entrega por usuario en esta ventana (ms). `high` la salta. */
  readonly globalCapMs: number;
  /** Enfriamiento por evento cuando no hay override. */
  readonly defaultEventCooldownMs: number;
  /** Vigencia de una clave en la LRU de deduplicación. */
  readonly dedupTtlMs: number;
  /** Vigencia de los contadores de fusión pendientes. */
  readonly mergeWindowMs: number;
  /** Overrides por clave de evento (`sourceEvent ?? kind`). */
  readonly eventCooldownMs: Readonly<Record<string, number>>;
  /** Tamaño máximo de la LRU de deduplicación. */
  readonly dedupCap: number;
}

/**
 * Configuración por defecto. Los valores temporales se migran literalmente del
 * origen; el mapa `eventCooldownMs` del origen contenía claves de la vertical
 * (`derived_fatigue`, `onHeartRateSpike`, …) y NO se migra: es vocabulario de
 * dominio deportivo, no del Core (D-N5).
 */
export const DEFAULT_OPTIMIZER_CONFIG: OptimizerConfig = {
  globalCapMs: 60_000,
  defaultEventCooldownMs: 30_000,
  dedupTtlMs: 5 * 60_000,
  mergeWindowMs: 5 * 60_000,
  eventCooldownMs: {},
  dedupCap: 500,
};

export type OptimizerDecisionReason =
  | "pass"
  | "duplicate"
  | "event_cooldown"
  | "global_cap";

export interface OptimizerDecision {
  readonly allow: boolean;
  readonly reason: OptimizerDecisionReason;
  /** Eventos extra fusionados cuando `allow` es `true`. */
  readonly mergedCount: number;
  /** Sufijo de presentación (p. ej. `" (+3)"`); vacío si no hay fusión. */
  readonly mergedSuffix: string;
  readonly tier: NotificationTier;
  readonly key: string;
}

/** Contadores acumulados del optimizador. */
export interface OptimizerStats {
  readonly fired: number;
  readonly merged: number;
  readonly droppedDuplicate: number;
  readonly droppedCooldown: number;
  readonly droppedGlobal: number;
}

/** Estado mutable y explícito del optimizador. Lo posee el llamante. */
export interface OptimizerState {
  readonly dedup: Map<string, number>;
  readonly lastFiredByKey: Map<string, number>;
  readonly pendingByKey: Map<string, { count: number; at: number }>;
  readonly lastDeliveryByUser: Map<string, { at: number; tier: NotificationTier }>;
  stats: OptimizerStats;
}

const EMPTY_STATS: OptimizerStats = {
  fired: 0,
  merged: 0,
  droppedDuplicate: 0,
  droppedCooldown: 0,
  droppedGlobal: 0,
};

/** Crea un estado limpio. Sustituye a `_resetOptimizerForTests` del origen. */
export function createOptimizerState(): OptimizerState {
  return {
    dedup: new Map(),
    lastFiredByKey: new Map(),
    pendingByKey: new Map(),
    lastDeliveryByUser: new Map(),
    stats: EMPTY_STATS,
  };
}

/** Instantánea de contadores. */
export function optimizerStats(state: OptimizerState): OptimizerStats {
  return { ...state.stats };
}

function eventKey(source: NotificationSourceMessage): string {
  return `${source.userId}:${source.sourceEvent ?? source.kind}`;
}

function minuteEpoch(
  source: NotificationSourceMessage,
  now: number,
  parsedCreatedAt: number | null,
): number {
  const meta = source.metadata;
  const value = meta ? meta["minuteEpoch"] : undefined;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  const base = parsedCreatedAt ?? now;
  return Math.floor(base / 60_000);
}

function cooldownFor(
  source: NotificationSourceMessage,
  config: OptimizerConfig,
): number {
  const key = source.sourceEvent ?? source.kind;
  return config.eventCooldownMs[key] ?? config.defaultEventCooldownMs;
}

function lruSet(
  map: Map<string, number>,
  key: string,
  at: number,
  cap: number,
): void {
  map.set(key, at);
  if (map.size <= cap) return;
  const oldest = map.keys().next().value;
  if (oldest !== undefined) map.delete(oldest);
}

function gcPending(state: OptimizerState, now: number, windowMs: number): void {
  if (state.pendingByKey.size < 64) return;
  for (const [key, value] of state.pendingByKey) {
    if (now - value.at > windowMs) state.pendingByKey.delete(key);
  }
}

function bumpPending(state: OptimizerState, key: string, now: number): number {
  const current = state.pendingByKey.get(key) ?? { count: 0, at: now };
  const next = current.count + 1;
  state.pendingByKey.set(key, { count: next, at: now });
  return next;
}

function emit(debug: NotificationDebugPort | null, event: Parameters<NotificationDebugPort>[0]): void {
  if (!debug) return;
  debug(event);
}

/** Entrada de la decisión. `now` y `createdAtMs` los aporta el llamante (D-N3). */
export interface EvaluateInput {
  readonly source: NotificationSourceMessage;
  /** Instante actual en ms desde epoch. */
  readonly now: number;
  /** `createdAt` ya resuelto a ms; `null` si no lo hay o no es interpretable. */
  readonly createdAtMs?: number | null;
  readonly config?: OptimizerConfig;
  readonly debug?: NotificationDebugPort | null;
}

/**
 * Decide si un mensaje debe entregarse ahora. Debe invocarse exactamente una
 * vez por mensaje y consumidor. Muta `state` de forma explícita; no lee reloj
 * ni entorno.
 */
export function evaluateDelivery(
  state: OptimizerState,
  input: EvaluateInput,
): OptimizerDecision {
  const { source, now } = input;
  const config = input.config ?? DEFAULT_OPTIMIZER_CONFIG;
  const debug = input.debug ?? null;

  const tier = classifyPriority(source.priority);
  const key = eventKey(source);
  const dedupKey = `${key}:${minuteEpoch(source, now, input.createdAtMs ?? null)}`;

  const drop = (
    reason: Exclude<OptimizerDecisionReason, "pass">,
  ): OptimizerDecision => ({
    allow: false,
    reason,
    mergedCount: 0,
    mergedSuffix: "",
    tier,
    key,
  });

  // 1. Deduplicación por (usuario, evento, minuto).
  const seenAt = state.dedup.get(dedupKey);
  if (seenAt !== undefined && now - seenAt < config.dedupTtlMs) {
    state.stats = { ...state.stats, droppedDuplicate: state.stats.droppedDuplicate + 1 };
    emit(debug, { decision: "drop", reason: "duplicate", key, tier });
    return drop("duplicate");
  }

  // 2. Enfriamiento por evento.
  const lastFired = state.lastFiredByKey.get(key) ?? 0;
  if (now - lastFired < cooldownFor(source, config)) {
    const pending = bumpPending(state, key, now);
    gcPending(state, now, config.mergeWindowMs);
    state.stats = { ...state.stats, droppedCooldown: state.stats.droppedCooldown + 1 };
    emit(debug, { decision: "drop", reason: "event_cooldown", key, tier, pending });
    return drop("event_cooldown");
  }

  // 3. Tope global por usuario; `high` lo salta si la anterior no era `high`.
  const lastUser = state.lastDeliveryByUser.get(source.userId);
  if (lastUser && now - lastUser.at < config.globalCapMs) {
    const highPreempts = tier === "high" && lastUser.tier !== "high";
    if (!highPreempts) {
      const pending = bumpPending(state, key, now);
      gcPending(state, now, config.mergeWindowMs);
      state.stats = { ...state.stats, droppedGlobal: state.stats.droppedGlobal + 1 };
      emit(debug, { decision: "drop", reason: "global_cap", key, tier, pending });
      return drop("global_cap");
    }
  }

  // 4. Pasa: sella el estado y recoge los pendientes fusionables.
  lruSet(state.dedup, dedupKey, now, config.dedupCap);
  state.lastFiredByKey.set(key, now);
  state.lastDeliveryByUser.set(source.userId, { at: now, tier });

  const pending = state.pendingByKey.get(key);
  let mergedCount = 0;
  if (pending && pending.count > 0 && now - pending.at < config.mergeWindowMs) {
    mergedCount = pending.count;
  }
  state.pendingByKey.delete(key);

  state.stats = {
    ...state.stats,
    fired: state.stats.fired + 1,
    merged: mergedCount > 0 ? state.stats.merged + 1 : state.stats.merged,
  };
  emit(debug, { decision: "pass", reason: "pass", key, tier, mergedCount });

  return {
    allow: true,
    reason: "pass",
    mergedCount,
    mergedSuffix: mergedCount > 0 ? ` (+${mergedCount})` : "",
    tier,
    key,
  };
}
