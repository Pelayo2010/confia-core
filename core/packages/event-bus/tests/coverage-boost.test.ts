import { describe, it, expect, vi } from "vitest";
import { createEventBus, InMemoryEventBus, EventBusBuilder } from "@pelayo2010/event-bus";
import { isOk, ok, err, coreError, messageOf } from "../src/result.js";

describe("event-bus — result helpers", () => {
  it("isOk distingue ramas", () => {
    expect(isOk(ok(1))).toBe(true);
    expect(isOk(err("e") as any)).toBe(false);
  });

  it("coreError incluye details cuando se aportan", () => {
    const e = coreError("CODE", "msg", { a: "1" });
    expect(e).toEqual({ code: "CODE", message: "msg", details: { a: "1" } });
  });

  it("coreError omite details cuando no se aportan", () => {
    const e = coreError("CODE", "msg");
    expect(e).toEqual({ code: "CODE", message: "msg" });
  });

  it("messageOf normaliza distintos tipos de causa", () => {
    expect(messageOf("plain")).toBe("plain");
    expect(messageOf(new Error("boom"))).toBe("boom");
    expect(messageOf(42)).toBe("42");
  });
});

describe("InMemoryEventBus — ramas adicionales", () => {
  it("subscribe rechaza topics inválidos", () => {
    const bus = createEventBus();
    const res = bus.subscribe("invalid" as any, () => {});
    expect(res.ok).toBe(false);
  });

  it("subscribe rechaza handlers no-función", () => {
    const bus = createEventBus();
    const res = bus.subscribe("a.b", "no-fn" as any);
    expect(res.ok).toBe(false);
  });

  it("publish rechaza topics inválidos", async () => {
    const bus = createEventBus();
    const res = await bus.publish("invalid" as any, {});
    expect(res.ok).toBe(false);
  });

  it("publish rechaza source vacío", async () => {
    const bus = createEventBus();
    const res = await bus.publish("a.b", {}, { source: "   " });
    expect(res.ok).toBe(false);
  });

  it("publish acepta source válido", async () => {
    const bus = createEventBus();
    bus.subscribe("a.b", () => {});
    const res = await bus.publish("a.b", {}, { source: "svc" });
    expect(res.ok).toBe(true);
  });

  it("publish falla en bus disposed", async () => {
    const bus = createEventBus();
    bus.dispose();
    const res = await bus.publish("a.b", {});
    expect(res.ok).toBe(false);
  });

  it("clear falla en bus disposed", () => {
    const bus = createEventBus();
    bus.dispose();
    const res = bus.clear();
    expect(res.ok).toBe(false);
  });

  it("clear sin topic limpia todo", () => {
    const bus = createEventBus();
    bus.subscribe("a.b", () => {});
    bus.subscribe("c.d", () => {});
    const res = bus.clear();
    expect(res.ok).toBe(true);
    expect(bus.topics()).toEqual([]);
  });

  it("clear con topic inválido devuelve error", () => {
    const bus = createEventBus();
    const res = bus.clear("invalid" as any);
    expect(res.ok).toBe(false);
  });

  it("clear con topic inexistente es ok", () => {
    const bus = createEventBus();
    const res = bus.clear("a.b");
    expect(res.ok).toBe(true);
  });

  it("clear con topic existente lo elimina", () => {
    const bus = createEventBus();
    bus.subscribe("a.b", () => {});
    const res = bus.clear("a.b");
    expect(res.ok).toBe(true);
    expect(bus.topics()).not.toContain("a.b");
  });

  it("handlerCount con topic inválido devuelve error", () => {
    const bus = createEventBus();
    const res = bus.handlerCount("invalid" as any);
    expect(res.ok).toBe(false);
  });

  it("handlerCount con topic sin handlers devuelve 0", () => {
    const bus = createEventBus();
    const res = bus.handlerCount("a.b");
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.value).toBe(0);
  });

  it("dispose es idempotente", () => {
    const bus = createEventBus();
    bus.dispose();
    bus.dispose();
    expect(bus.isDisposed).toBe(true);
  });

  it("aísla fallos de handlers y los reporta en failures", async () => {
    const bus = createEventBus();
    bus.subscribe("a.b", () => {
      throw new Error("boom");
    });
    const res = await bus.publish("a.b", {});
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.delivered).toBe(0);
      expect(res.value.failures).toHaveLength(1);
      expect(res.value.failures[0]?.code).toBe("EVENT_BUS_HANDLER");
    }
  });

  it("aísla fallos de handlers asíncronos", async () => {
    const bus = createEventBus();
    bus.subscribe("a.b", async () => {
      throw new Error("boom-async");
    });
    const res = await bus.publish("a.b", {});
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.value.failures).toHaveLength(1);
  });

  it("handler rejecting sin Error usa fallback de mensaje", async () => {
    const bus = createEventBus();
    bus.subscribe("a.b", () => Promise.reject(null));
    const res = await bus.publish("a.b", {});
    if (res.ok) expect(res.value.failures[0]?.message).toContain("unknown handler failure");
  });

  it("unsubscribe es idempotente", async () => {
    const bus = createEventBus();
    const sub = bus.subscribe("a.b", () => {});
    if (sub.ok) {
      sub.value.unsubscribe();
      sub.value.unsubscribe();
      expect(sub.value.active).toBe(false);
    }
    expect(bus.topics()).not.toContain("a.b");
  });

  it("usa idFactory y now personalizados", async () => {
    let counter = 0;
    const bus = new InMemoryEventBus({
      idFactory: () => `custom-${++counter}`,
      now: () => 12345,
    });
    let captured: any;
    bus.subscribe("a.b", (ev) => {
      captured = ev;
    });
    await bus.publish("a.b", { x: 1 });
    expect(captured.id).toBe("custom-1");
    expect(captured.timestamp).toBe(12345);
  });

  it("topics() sólo lista topics con handlers activos", () => {
    const bus = createEventBus();
    const sub = bus.subscribe("a.b", () => {});
    if (sub.ok) sub.value.unsubscribe();
    expect(bus.topics()).not.toContain("a.b");
  });
});

describe("EventBusBuilder", () => {
  it("propaga idFactory y now al bus construido", async () => {
    const idFactory = vi.fn(() => "fixed-id");
    const now = vi.fn(() => 999);
    const bus = new EventBusBuilder().withIdFactory(idFactory).withNow(now).build();
    let captured: any;
    bus.subscribe("a.b", (ev) => {
      captured = ev;
    });
    await bus.publish("a.b", {});
    expect(captured.id).toBe("fixed-id");
    expect(captured.timestamp).toBe(999);
  });
});
