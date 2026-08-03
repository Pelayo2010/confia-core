import { describe, expect, it, vi } from "vitest";
import { OpenTelemetryExporter } from "../src/exporters/opentelemetry-exporter.js";
import type { MetricEvent } from "../src/metric-event.js";
import type { OTelMeterLike } from "../src/exporters/opentelemetry-exporter.js";

function ev(partial: Partial<MetricEvent>): MetricEvent {
  return {
    kind: "counter",
    name: "requests",
    value: 1,
    timestamp: 0,
    ...partial,
  } as MetricEvent;
}

function makeMeter(): OTelMeterLike & {
  counter: { add: ReturnType<typeof vi.fn> };
  upDown: { add: ReturnType<typeof vi.fn> };
  histogram: { record: ReturnType<typeof vi.fn> };
} {
  const counter = { add: vi.fn() };
  const upDown = { add: vi.fn() };
  const histogram = { record: vi.fn() };
  return {
    counter,
    upDown,
    histogram,
    createCounter: vi.fn(() => counter),
    createUpDownCounter: vi.fn(() => upDown),
    createHistogram: vi.fn(() => histogram),
  };
}

describe("OpenTelemetryExporter", () => {
  it("defaults id to opentelemetry", () => {
    const meter = makeMeter();
    const exporter = new OpenTelemetryExporter({ meter });
    expect(exporter.id).toBe("opentelemetry");
  });

  it("accepts custom id", () => {
    const meter = makeMeter();
    const exporter = new OpenTelemetryExporter({ id: "otel-custom", meter });
    expect(exporter.id).toBe("otel-custom");
  });

  it("creates a counter lazily and reuses it across exports", () => {
    const meter = makeMeter();
    const exporter = new OpenTelemetryExporter({ meter });
    exporter.export(ev({ kind: "counter", name: "hits", value: 2, tags: { a: "1" } }));
    exporter.export(ev({ kind: "counter", name: "hits", value: 3, tags: { a: "1" } }));
    expect(meter.createCounter).toHaveBeenCalledTimes(1);
    expect(meter.counter.add).toHaveBeenNthCalledWith(1, 2, { a: "1" });
    expect(meter.counter.add).toHaveBeenNthCalledWith(2, 3, { a: "1" });
  });

  it("creates a histogram lazily and records values", () => {
    const meter = makeMeter();
    const exporter = new OpenTelemetryExporter({ meter });
    exporter.export(ev({ kind: "histogram", name: "latency", value: 42 }));
    exporter.export(ev({ kind: "histogram", name: "latency", value: 7 }));
    expect(meter.createHistogram).toHaveBeenCalledTimes(1);
    expect(meter.histogram.record).toHaveBeenNthCalledWith(1, 42, undefined);
    expect(meter.histogram.record).toHaveBeenNthCalledWith(2, 7, undefined);
  });

  it("simulates a gauge via up-down counter using delta from last value", () => {
    const meter = makeMeter();
    const exporter = new OpenTelemetryExporter({ meter });
    exporter.export(ev({ kind: "gauge", name: "queue", value: 10, tags: { q: "x" } }));
    exporter.export(ev({ kind: "gauge", name: "queue", value: 7, tags: { q: "x" } }));
    expect(meter.createUpDownCounter).toHaveBeenCalledTimes(1);
    expect(meter.upDown.add).toHaveBeenNthCalledWith(1, 10, { q: "x" });
    expect(meter.upDown.add).toHaveBeenNthCalledWith(2, -3, { q: "x" });
  });

  it("tracks gauge deltas independently per tag set", () => {
    const meter = makeMeter();
    const exporter = new OpenTelemetryExporter({ meter });
    exporter.export(ev({ kind: "gauge", name: "queue", value: 5, tags: { q: "a" } }));
    exporter.export(ev({ kind: "gauge", name: "queue", value: 9, tags: { q: "b" } }));
    expect(meter.upDown.add).toHaveBeenNthCalledWith(1, 5, { q: "a" });
    expect(meter.upDown.add).toHaveBeenNthCalledWith(2, 9, { q: "b" });
  });

  it("shutdown clears internal instrument caches and gauge deltas", () => {
    const meter = makeMeter();
    const exporter = new OpenTelemetryExporter({ meter });
    exporter.export(ev({ kind: "counter", name: "hits", value: 1 }));
    exporter.export(ev({ kind: "gauge", name: "queue", value: 10 }));
    exporter.shutdown();
    exporter.export(ev({ kind: "counter", name: "hits", value: 1 }));
    exporter.export(ev({ kind: "gauge", name: "queue", value: 3 }));
    // after shutdown, caches reset so create* is called again
    expect(meter.createCounter).toHaveBeenCalledTimes(2);
    // gauge delta baseline reset to 0
    expect(meter.upDown.add).toHaveBeenLastCalledWith(3, undefined);
  });
});
