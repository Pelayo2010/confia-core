import { describe, it, expect } from "vitest";
import {
  DEFAULT_OPTIMIZER_CONFIG,
  MEDIUM_DELAY_MS,
  SEEN_MESSAGES_CAP,
  cancelNotification,
  dispatchNotification,
  isDispatchable,
  optimizerStats,
  createOptimizerState,
  evaluateDelivery,
} from "@pelayo2010/notifications";
import type {
  NotificationDeliveryPort,
  NotificationLogPort,
  NotificationPayload,
  NotificationSourceMessage,
} from "@pelayo2010/notifications";

function payload(overrides: Partial<NotificationPayload> = {}): NotificationPayload {
  return {
    sourceMessageId: "m1",
    userId: "u1",
    tier: "high",
    kind: "coaching",
    message: "hola",
    timestamp: "2024-01-01T00:00:00.000Z",
    metadata: {},
    ...overrides,
  };
}

describe("@pelayo2010/notifications — public API", () => {
  describe("constantes", () => {
    it("DEFAULT_OPTIMIZER_CONFIG expone los valores por defecto documentados", () => {
      expect(DEFAULT_OPTIMIZER_CONFIG).toEqual({
        globalCapMs: 60_000,
        defaultEventCooldownMs: 30_000,
        dedupTtlMs: 5 * 60_000,
        mergeWindowMs: 5 * 60_000,
        eventCooldownMs: {},
        dedupCap: 500,
      });
    });

    it("MEDIUM_DELAY_MS es 8000", () => {
      expect(MEDIUM_DELAY_MS).toBe(8_000);
    });

    it("SEEN_MESSAGES_CAP es 200", () => {
      expect(SEEN_MESSAGES_CAP).toBe(200);
    });
  });

  describe("isDispatchable", () => {
    const base: NotificationSourceMessage = {
      id: "1",
      userId: "u1",
      kind: "coaching",
      priority: 1,
      message: "hola",
    };

    it("es true cuando id, userId y message no están vacíos", () => {
      expect(isDispatchable(base)).toBe(true);
    });

    it("es false si el id está vacío", () => {
      expect(isDispatchable({ ...base, id: "" })).toBe(false);
    });

    it("es false si el userId está vacío", () => {
      expect(isDispatchable({ ...base, userId: "" })).toBe(false);
    });

    it("es false si el mensaje está vacío", () => {
      expect(isDispatchable({ ...base, message: "" })).toBe(false);
    });
  });

  describe("optimizerStats", () => {
    it("devuelve contadores en cero para un estado recién creado", () => {
      const state = createOptimizerState();
      expect(optimizerStats(state)).toEqual({
        fired: 0,
        merged: 0,
        droppedDuplicate: 0,
        droppedCooldown: 0,
        droppedGlobal: 0,
      });
    });

    it("refleja las entregas permitidas y descartadas tras evaluar mensajes", () => {
      const state = createOptimizerState();
      const source: NotificationSourceMessage = {
        id: "1",
        userId: "u1",
        kind: "coaching",
        priority: 1,
        message: "hola",
      };
      evaluateDelivery(state, { source, now: 100_000 });
      evaluateDelivery(state, { source, now: 100_000 }); // mismo minuto -> duplicado
      const stats = optimizerStats(state);
      expect(stats.fired).toBe(1);
      expect(stats.droppedDuplicate).toBe(1);
    });

    it("devuelve una copia, no la referencia interna", () => {
      const state = createOptimizerState();
      const stats = optimizerStats(state);
      (stats as any).fired = 999;
      expect(optimizerStats(state).fired).toBe(0);
    });
  });

  describe("dispatchNotification", () => {
    function port(channel: "in_app" | "push" | "vibration", emitted = true): NotificationDeliveryPort {
      return {
        channel,
        enabled: true,
        deliver: async () => ({ ok: true, value: { channel, emitted } }),
      };
    }

    it("entrega por los canales habilitados y reporta los emitidos", async () => {
      const result = await dispatchNotification(payload(), ["in_app", "push"], [port("in_app"), port("push")]);
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.value.delivered.sort()).toEqual(["in_app", "push"].sort());
        expect(result.value.failures).toEqual([]);
      }
    });

    it("marca como skipped los canales sin puerto disponible o deshabilitado", async () => {
      const disabled: NotificationDeliveryPort = { ...port("push"), enabled: false };
      const result = await dispatchNotification(payload(), ["in_app", "push"], [port("in_app"), disabled]);
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.value.delivered).toEqual(["in_app"]);
        expect(result.value.skipped).toEqual(["push"]);
      }
    });

    it("falla si ningún canal solicitado está disponible", async () => {
      const result = await dispatchNotification(payload(), ["push"], [port("in_app")]);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe("notifications/channel-unavailable");
    });

    it("registra el log sólo si hubo al menos una entrega emitida", async () => {
      let recorded = false;
      const logPort: NotificationLogPort = {
        record: async () => {
          recorded = true;
          return { ok: true, value: undefined };
        },
      };
      const result = await dispatchNotification(payload(), ["in_app"], [port("in_app")], logPort);
      expect(result.ok).toBe(true);
      if (result.ok) expect(result.value.logged).toBe(true);
      expect(recorded).toBe(true);
    });

    it("no falla el fan-out entero si un canal reporta error", async () => {
      const failing: NotificationDeliveryPort = {
        channel: "push",
        enabled: true,
        deliver: async () => ({ ok: false, error: { code: "boom", message: "fail" } as any }),
      };
      const result = await dispatchNotification(payload(), ["in_app", "push"], [port("in_app"), failing]);
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.value.delivered).toEqual(["in_app"]);
        expect(result.value.failures).toHaveLength(1);
        expect(result.value.failures[0]?.channel).toBe("push");
      }
    });
  });

  describe("cancelNotification", () => {
    it("cancela sólo los puertos que soportan cancelación y confirman éxito", async () => {
      const cancellable: NotificationDeliveryPort = {
        channel: "push",
        enabled: true,
        deliver: async () => ({ ok: true, value: { channel: "push", emitted: true } }),
        cancel: async () => ({ ok: true, value: undefined }),
      };
      const noCancel: NotificationDeliveryPort = {
        channel: "in_app",
        enabled: true,
        deliver: async () => ({ ok: true, value: { channel: "in_app", emitted: true } }),
      };
      const result = await cancelNotification(payload(), [cancellable, noCancel]);
      expect(result.ok).toBe(true);
      if (result.ok) expect(result.value).toEqual(["push"]);
    });

    it("devuelve lista vacía si ningún puerto soporta cancelación", async () => {
      const noCancel: NotificationDeliveryPort = {
        channel: "in_app",
        enabled: true,
        deliver: async () => ({ ok: true, value: { channel: "in_app", emitted: true } }),
      };
      const result = await cancelNotification(payload(), [noCancel]);
      expect(result.ok).toBe(true);
      if (result.ok) expect(result.value).toEqual([]);
    });

    it("excluye los puertos cuya cancelación falla", async () => {
      const failingCancel: NotificationDeliveryPort = {
        channel: "push",
        enabled: true,
        deliver: async () => ({ ok: true, value: { channel: "push", emitted: true } }),
        cancel: async () => ({ ok: false, error: { code: "boom", message: "fail" } as any }),
      };
      const result = await cancelNotification(payload(), [failingCancel]);
      expect(result.ok).toBe(true);
      if (result.ok) expect(result.value).toEqual([]);
    });
  });
});
