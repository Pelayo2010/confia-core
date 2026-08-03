import { describe, it, expect } from "vitest";
import { 
  isValidEventTopic, 
  parseEventTopic, 
  createEventBus, 
  InMemoryEventBus,
  EventBusBuilder,
  MIN_TOPIC_SEGMENTS,
  MAX_TOPIC_SEGMENTS
} from "@pelayo2010/event-bus";

describe("Event Bus", () => {
  describe("Constantes de Topic", () => {
    it("debe exponer límites de segmentos", () => {
      expect(MIN_TOPIC_SEGMENTS).toBeGreaterThan(0);
      expect(MAX_TOPIC_SEGMENTS).toBeGreaterThan(MIN_TOPIC_SEGMENTS);
    });
  });

  describe("isValidEventTopic", () => {
    it("debe validar topics correctos", () => {
      expect(isValidEventTopic("domain.action")).toBe(true);
      expect(isValidEventTopic("domain.action.qualifier")).toBe(true);
    });

    it("debe rechazar topics incorrectos", () => {
      expect(isValidEventTopic("")).toBe(false);
      expect(isValidEventTopic("onlyone")).toBe(false);
      expect(isValidEventTopic("too.many.segments.in.this.topic.string.extra.one")).toBe(false);
    });
  });

  describe("parseEventTopic", () => {
    it("debe parsear un topic válido", () => {
      const result = parseEventTopic("core.init");
      expect(result.ok).toBe(true);
      if (result.ok) expect(result.value).toBe("core.init");
    });

    it("debe devolver error para topic inválido", () => {
      const result = parseEventTopic("invalid");
      expect(result.ok).toBe(false);
    });
  });

  describe("InMemoryEventBus", () => {
    it("debe permitir suscripción y publicación", async () => {
      const bus = createEventBus();
      let received: any = null;
      bus.subscribe("test.event", (env) => { received = env.payload; });

      const pubResult = await bus.publish("test.event", { foo: "bar" });
      expect(pubResult.ok).toBe(true);
      expect(received).toEqual({ foo: "bar" });
    });

    it("debe permitir desuscripción", async () => {
      const bus = createEventBus();
      let count = 0;
      const sub = bus.subscribe("test.event", () => { count++; });
      if (sub.ok) sub.value.unsubscribe();

      await bus.publish("test.event", {});
      expect(count).toBe(0);
    });

    it("debe manejar el ciclo de vida", async () => {
      const bus = createEventBus();
      bus.dispose();
      expect(bus.isDisposed).toBe(true);
      const subResult = bus.subscribe("test.event", () => {});
      expect(subResult.ok).toBe(false);
    });

    it("debe contar handlers y listar topics", () => {
      const bus = createEventBus();
      bus.subscribe("a.b", () => {});
      bus.subscribe("a.b", () => {});
      bus.subscribe("c.d", () => {});

      expect(bus.topics()).toContain("a.b");
      expect(bus.topics()).toContain("c.d");
      expect(bus.handlerCount("a.b").ok ? (bus.handlerCount("a.b") as any).value : 0).toBe(2);
    });
  });

  describe("EventBusBuilder", () => {
    it("debe construir un bus correctamente", () => {
      const builder = new EventBusBuilder();
      const bus = builder.build();
      expect(bus).toBeInstanceOf(InMemoryEventBus);
    });
  });
});
