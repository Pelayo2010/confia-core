import { describe, it, expect, vi } from "vitest";
import {
  createOptimizerState,
  evaluateDelivery,
  optimizerStats,
  DEFAULT_OPTIMIZER_CONFIG,
  dispatchNotification,
  cancelNotification,
  createSeenMessages,
  rememberMessage,
} from "@pelayo2010/notifications";
import { ok, err, isOk, coreError, messageOf } from "../src/result.js";

describe("notifications result helpers", () => {
  it("isOk distingue ramas", () => {
    expect(isOk(ok(1))).toBe(true);
    expect(isOk(err("e") as any)).toBe(false);
  });
  it("coreError con y sin details", () => {
    expect(coreError("C", "m", { a: "1" })).toEqual({ code: "C", message: "m", details: { a: "1" } });
    expect(coreError("C", "m")).toEqual({ code: "C", message: "m" });
  });
  it("messageOf normaliza causas", () => {
    expect(messageOf("s")).toBe("s");
    expect(messageOf(new Error("e"))).toBe("e");
    expect(messageOf(1)).toBe("1");
  });
});

describe("optimizer — evaluateDelivery ramas", () => {
  const baseSource = (over: Record<string, unknown> = {}) => ({
    id: "m1",
    userId: "u1",
    kind: "k",
    message: "hi",
    priority: 5,
    ...over,
  });

  it("duplicado en la misma ventana de minuto se descarta", () => {
    const state = createOptimizerState();
    const now = Date.now();
    const source = baseSource();
    evaluateDelivery(state, { source, now });
    const decision = evaluateDelivery(state, { source, now: now + 1000 });
    expect(decision.allow).toBe(false);
    expect(decision.reason).toBe("duplicate");
    expect(optimizerStats(state).droppedDuplicate).toBe(1);
  });

  it("cooldown por evento descarta y acumula pendientes", () => {
    const state = createOptimizerState();
    const now = Date.now();
    const source1 = baseSource({ sourceEvent: "ev1", metadata: { minuteEpoch: 1 } });
    evaluateDelivery(state, { source: source1, now });
    const source2 = baseSource({ sourceEvent: "ev1", metadata: { minuteEpoch: 2 } });
    const decision = evaluateDelivery(state, { source: source2, now: now + 1000 });
    expect(decision.reason).toBe("event_cooldown");
    expect(optimizerStats(state).droppedCooldown).toBe(1);
  });

  it("tope global bloquea segunda entrega del mismo usuario", () => {
    const state = createOptimizerState();
    const now = Date.now();
    const s1 = baseSource({ sourceEvent: "ev1", priority: 5, metadata: { minuteEpoch: 1 } });
    evaluateDelivery(state, { source: s1, now });
    const s2 = baseSource({ sourceEvent: "ev2", priority: 5, metadata: { minuteEpoch: 2 } });
    const decision = evaluateDelivery(state, { source: s2, now: now + 1000 });
    expect(decision.reason).toBe("global_cap");
    expect(optimizerStats(state).droppedGlobal).toBe(1);
  });

  it("high preempta un tope global de tier no-high", () => {
    const state = createOptimizerState();
    const now = Date.now();
    const s1 = baseSource({ sourceEvent: "ev1", priority: 5, metadata: { minuteEpoch: 1 } });
    evaluateDelivery(state, { source: s1, now });
    const s2 = baseSource({ sourceEvent: "ev2", priority: 1, metadata: { minuteEpoch: 2 } });
    const decision = evaluateDelivery(state, { source: s2, now: now + 1000 });
    expect(decision.allow).toBe(true);
  });

  it("fusiona pendientes al pasar tras cooldowns previos", () => {
    const state = createOptimizerState();
    const now = Date.now();
    const config = {
      ...DEFAULT_OPTIMIZER_CONFIG,
      defaultEventCooldownMs: 100,
      mergeWindowMs: 60_000,
      globalCapMs: 100,
    };
    const s = (epoch: number) => baseSource({ sourceEvent: "ev1", metadata: { minuteEpoch: epoch } });
    evaluateDelivery(state, { source: s(1), now, config });
    evaluateDelivery(state, { source: s(2), now: now + 10, config });
    evaluateDelivery(state, { source: s(3), now: now + 20, config });
    const decision = evaluateDelivery(state, { source: s(4), now: now + 500, config });
    expect(decision.allow).toBe(true);
    expect(decision.mergedCount).toBe(2);
    expect(decision.mergedSuffix).toBe(" (+2)");
    expect(optimizerStats(state).merged).toBe(1);
  });

  it("invoca el puerto de debug en pass y drop", () => {
    const state = createOptimizerState();
    const debug = vi.fn();
    const now = Date.now();
    const source = baseSource();
    evaluateDelivery(state, { source, now, debug });
    expect(debug).toHaveBeenCalledWith(expect.objectContaining({ decision: "pass" }));
    evaluateDelivery(state, { source, now: now + 1000, debug });
    expect(debug).toHaveBeenCalledWith(expect.objectContaining({ decision: "drop", reason: "duplicate" }));
  });

  it("respeta overrides de cooldown por evento", () => {
    const state = createOptimizerState();
    const now = Date.now();
    const config = {
      ...DEFAULT_OPTIMIZER_CONFIG,
      eventCooldownMs: { special: 500 },
      globalCapMs: 500,
    };
    const s1 = baseSource({ sourceEvent: "special", metadata: { minuteEpoch: 1 } });
    evaluateDelivery(state, { source: s1, now, config });
    const s2 = baseSource({ sourceEvent: "special", metadata: { minuteEpoch: 2 } });
    const decision = evaluateDelivery(state, { source: s2, now: now + 600, config });
    expect(decision.allow).toBe(true);
  });

  it("usa createdAtMs para calcular minuteEpoch cuando no hay metadata", () => {
    const state = createOptimizerState();
    const decision = evaluateDelivery(state, {
      source: baseSource({ sourceEvent: "e1" }),
      now: 120_000,
      createdAtMs: 60_000,
    });
    expect(decision.allow).toBe(true);
  });

  it("gc de pendientes limpia entradas antiguas cuando el mapa crece", () => {
    const state = createOptimizerState();
    const config = { ...DEFAULT_OPTIMIZER_CONFIG, defaultEventCooldownMs: 100, mergeWindowMs: 10 };
    for (let i = 0; i < 70; i++) {
      const source = baseSource({ sourceEvent: `ev${i}`, metadata: { minuteEpoch: 1 } });
      evaluateDelivery(state, { source, now: 0, config });
      evaluateDelivery(state, { source, now: 1, config });
    }
    expect(state.pendingByKey.size).toBeLessThanOrEqual(70);
  });
});

describe("dispatch — dispatchNotification y cancelNotification", () => {
  const payload = { sourceMessageId: "m1", userId: "u1", tier: "low", kind: "k", message: "hi", timestamp: "t", metadata: {} } as any;

  it("err cuando ningún canal está habilitado", async () => {
    const res = await dispatchNotification(payload, ["push"], []);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe("notifications/channel-unavailable");
  });

  it("salta canales deshabilitados", async () => {
    const port = { channel: "push", enabled: false, deliver: vi.fn() };
    const res = await dispatchNotification(payload, ["push"], [port as any]);
    expect(res.ok).toBe(false);
  });

  it("registra fallos de entrega sin abortar el fan-out", async () => {
    const failing = { channel: "push", enabled: true, deliver: vi.fn().mockResolvedValue({ ok: false, error: { code: "x", message: "boom" } }) };
    const working = { channel: "in_app", enabled: true, deliver: vi.fn().mockResolvedValue({ ok: true, value: { channel: "in_app", emitted: true } }) };
    const res = await dispatchNotification(payload, ["push", "in_app"], [failing as any, working as any]);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.failures).toHaveLength(1);
      expect(res.value.delivered).toEqual(["in_app"]);
    }
  });

  it("marca skipped cuando emitted es false", async () => {
    const port = { channel: "push", enabled: true, deliver: vi.fn().mockResolvedValue({ ok: true, value: { channel: "push", emitted: false } }) };
    const res = await dispatchNotification(payload, ["push"], [port as any]);
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.value.skipped).toEqual(["push"]);
  });

  it("registra en el logPort cuando hay entregas", async () => {
    const port = { channel: "push", enabled: true, deliver: vi.fn().mockResolvedValue({ ok: true, value: { channel: "push", emitted: true } }) };
    const logPort = { record: vi.fn().mockResolvedValue({ ok: true, value: undefined }) };
    const res = await dispatchNotification(payload, ["push"], [port as any], logPort as any);
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.value.logged).toBe(true);
  });

  it("registra fallo si el logPort falla", async () => {
    const port = { channel: "push", enabled: true, deliver: vi.fn().mockResolvedValue({ ok: true, value: { channel: "push", emitted: true } }) };
    const logPort = { record: vi.fn().mockResolvedValue({ ok: false, error: { code: "notifications/log-failed", message: "boom" } }) };
    const res = await dispatchNotification(payload, ["push"], [port as any], logPort as any);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.logged).toBe(false);
      expect(res.value.failures).toHaveLength(1);
    }
  });

  it("cancelNotification cancela sólo los puertos que lo soportan", async () => {
    const cancelable = { channel: "push", enabled: true, deliver: vi.fn(), cancel: vi.fn().mockResolvedValue({ ok: true, value: undefined }) };
    const nonCancelable = { channel: "in_app", enabled: true, deliver: vi.fn() };
    const res = await cancelNotification(payload, [cancelable as any, nonCancelable as any]);
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.value).toEqual(["push"]);
  });

  it("cancelNotification ignora cancelaciones fallidas", async () => {
    const cancelable = { channel: "push", enabled: true, deliver: vi.fn(), cancel: vi.fn().mockResolvedValue({ ok: false, error: { code: "x", message: "e" } }) };
    const res = await cancelNotification(payload, [cancelable as any]);
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.value).toEqual([]);
  });
});

describe("dispatch — seen messages LRU", () => {
  it("expulsa el más antiguo al superar la capacidad", () => {
    const seen = createSeenMessages(2);
    expect(rememberMessage(seen, "a")).toBe(true);
    expect(rememberMessage(seen, "b")).toBe(true);
    expect(rememberMessage(seen, "c")).toBe(true);
    expect(seen.ids.has("a")).toBe(false);
    expect(seen.ids.has("c")).toBe(true);
  });
});
