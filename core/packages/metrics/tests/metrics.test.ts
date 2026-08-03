import { describe, it, expect } from "vitest";
import { 
  createSeriesRegistry, 
  seriesKey,
  alwaysSampler,
  neverSampler,
  perKindSampler,
  lruCardinalityPolicy,
  unlimitedCardinalityPolicy,
  MetricSampler,
  createMetricsRegistry,
  ConsoleExporter,
  PrometheusExporter,
  OpenTelemetryExporter
} from "@pelayo2010/metrics";

describe("Metrics", () => {
  describe("SeriesRegistry y seriesKey", () => {
    it("debe gestionar LRU", () => {
      const registry = createSeriesRegistry(1).value as any;
      registry.touch("a");
      registry.touch("b");
      expect(registry.size()).toBe(1);
      expect(registry.has("a")).toBe(false);
    });

    it("debe generar seriesKey determinista", () => {
      expect(seriesKey("g", "n", { a: 1, b: 2 })).toBe(seriesKey("g", "n", { b: 2, a: 1 }));
      expect(seriesKey("g", "n")).toBe("g|n|");
    });
  });

  describe("Políticas de Muestreo", () => {
    const event: any = { kind: "counter", name: "t" };
    
    it("samplers básicos", () => {
      expect(alwaysSampler().shouldSample(event)).toBe(true);
      expect(neverSampler().shouldSample(event)).toBe(false);
    });

    it("perKindSampler", () => {
      const sampler = perKindSampler({ counter: neverSampler() });
      expect(sampler.shouldSample({ kind: "counter" } as any)).toBe(false);
      expect(sampler.shouldSample({ kind: "gauge" } as any)).toBe(true);
    });
  });

  describe("Políticas de Cardinalidad", () => {
    it("lruCardinalityPolicy admite series y recicla el slot más antiguo", () => {
      const created = lruCardinalityPolicy(2);
      expect(created.ok).toBe(true);
      if (!created.ok) return;
      const policy = created.value;
      expect(policy.id).toBe("lru-2");

      const first = policy.admit({ kind: "counter", name: "a" } as any);
      expect(first.admitted).toBe(true);
      expect(first.currentSeries).toBe(1);

      policy.admit({ kind: "counter", name: "b" } as any);
      expect(policy.activeSeries()).toBe(2);

      const third = policy.admit({ kind: "counter", name: "c" } as any);
      expect(third.admitted).toBe(true);
      expect(third.evictedKey).toBeDefined();
      expect(policy.activeSeries()).toBe(2);
    });

    it("lruCardinalityPolicy devuelve error con límite inválido", () => {
      expect(lruCardinalityPolicy(0).ok).toBe(false);
    });

    it("unlimitedCardinalityPolicy admite todo sin contabilizar series", () => {
      const policy = unlimitedCardinalityPolicy();
      expect(policy.id).toBe("unlimited");
      const decision = policy.admit({ kind: "counter", name: "x" } as any);
      expect(decision.admitted).toBe(true);
      expect(decision.currentSeries).toBe(0);
      expect(policy.activeSeries()).toBe(0);
      expect(policy.droppedSeries()).toBe(0);
    });
  });

  describe("MetricSampler", () => {
    it("debe integrar muestreo y cardinalidad", () => {
      const sampler = new MetricSampler({ sampling: neverSampler() });
      expect(sampler.decide({} as any).allow).toBe(false);
    });
  });

  describe("MetricsRegistry y Exporters", () => {
    it("debe despachar eventos", () => {
      const reg = createMetricsRegistry();
      let called = false;
      reg.register({ id: "t", export: () => { called = true; } } as any);
      reg.counter("c", 1);
      expect(called).toBe(true);
    });

    it("debe instanciar exportadores conocidos", () => {
      expect(new ConsoleExporter({ id: "c" })).toBeDefined();
      expect(new PrometheusExporter({ id: "p" })).toBeDefined();
      expect(new OpenTelemetryExporter({ id: "o", meter: {} as any })).toBeDefined();
    });
  });
});
