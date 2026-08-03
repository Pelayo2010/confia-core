import { describe, expect, it, vi } from "vitest";
import { createMetricsRegistry, MetricsRegistry } from "../src/registry.js";
import type { MetricsExporter } from "../src/exporter.js";
import type { MetricEvent } from "../src/metric-event.js";

function makeExporter(id: string, overrides: Partial<MetricsExporter> = {}): MetricsExporter {
  return {
    id,
    export: vi.fn(),
    ...overrides,
  };
}

describe("MetricsRegistry", () => {
  it("createMetricsRegistry builds an instance", () => {
    const registry = createMetricsRegistry();
    expect(registry).toBeInstanceOf(MetricsRegistry);
  });

  it("registers exporters passed via options constructor", () => {
    const exporter = makeExporter("a");
    const registry = createMetricsRegistry({ exporters: [exporter] });
    expect(registry.list()).toHaveLength(1);
  });

  it("rejects exporter without export function", () => {
    const registry = createMetricsRegistry();
    const bad = { id: "x" } as unknown as MetricsExporter;
    const result = registry.register(bad);
    expect(result.ok).toBe(false);
  });

  it("rejects exporter with empty id", () => {
    const registry = createMetricsRegistry();
    const bad = makeExporter("");
    const result = registry.register(bad);
    expect(result.ok).toBe(false);
  });

  it("rejects duplicate exporter ids", () => {
    const registry = createMetricsRegistry();
    registry.register(makeExporter("dup"));
    const result = registry.register(makeExporter("dup"));
    expect(result.ok).toBe(false);
  });

  it("register fails when registry is disposed", async () => {
    const registry = createMetricsRegistry();
    await registry.dispose();
    const result = registry.register(makeExporter("a"));
    expect(result.ok).toBe(false);
  });

  it("unregister removes an existing exporter and returns true", () => {
    const registry = createMetricsRegistry();
    registry.register(makeExporter("a"));
    expect(registry.unregister("a")).toBe(true);
    expect(registry.list()).toHaveLength(0);
  });

  it("unregister returns false for unknown id", () => {
    const registry = createMetricsRegistry();
    expect(registry.unregister("nope")).toBe(false);
  });

  it("dispatches counter/gauge/histogram to all registered exporters", () => {
    const exporter = makeExporter("a");
    const registry = createMetricsRegistry({ exporters: [exporter] });
    registry.counter("c", 1);
    registry.gauge("g", 2);
    registry.histogram("h", 3);
    expect(exporter.export).toHaveBeenCalledTimes(3);
  });

  it("ignores events with empty name", () => {
    const exporter = makeExporter("a");
    const registry = createMetricsRegistry({ exporters: [exporter] });
    registry.counter("", 1);
    expect(exporter.export).not.toHaveBeenCalled();
  });

  it("ignores events with non-finite value", () => {
    const exporter = makeExporter("a");
    const registry = createMetricsRegistry({ exporters: [exporter] });
    registry.counter("c", Number.NaN);
    registry.gauge("g", Number.POSITIVE_INFINITY);
    expect(exporter.export).not.toHaveBeenCalled();
  });

  it("dispatch is a no-op once the registry is disposed", async () => {
    const exporter = makeExporter("a");
    const registry = createMetricsRegistry({ exporters: [exporter] });
    await registry.dispose();
    registry.counter("c", 1);
    expect(exporter.export).not.toHaveBeenCalled();
  });

  it("uses injected clock for event timestamps", () => {
    const clock = vi.fn(() => 123);
    let captured: MetricEvent | undefined;
    const exporter = makeExporter("a", {
      export: (event) => {
        captured = event;
      },
    });
    const registry = createMetricsRegistry({ exporters: [exporter], clock });
    registry.counter("c", 1);
    expect(captured?.timestamp).toBe(123);
  });

  it("records a synchronous export failure without throwing", () => {
    const exporter = makeExporter("boom", {
      export: () => {
        throw new Error("boom fail");
      },
    });
    const registry = createMetricsRegistry({ exporters: [exporter] });
    registry.counter("c", 1);
    const stats = registry.stats();
    expect(stats.exportErrors).toBe(1);
    expect(registry.failures()).toHaveLength(1);
    expect(registry.failures()[0]?.message).toContain("boom fail");
  });

  it("records an asynchronous export failure", async () => {
    const exporter = makeExporter("async-boom", {
      export: () => Promise.reject(new Error("async fail")),
    });
    const registry = createMetricsRegistry({ exporters: [exporter] });
    registry.counter("c", 1);
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(registry.stats().exportErrors).toBe(1);
  });

  it("resolves asynchronous export success and records latency", async () => {
    const exporter = makeExporter("async-ok", {
      export: () => Promise.resolve(),
    });
    const registry = createMetricsRegistry({ exporters: [exporter] });
    registry.counter("c", 1);
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(registry.stats().avgExportLatencyMs).toBeGreaterThanOrEqual(0);
    expect(registry.stats().exportErrors).toBe(0);
  });

  it("caps retained failures at maxRetainedFailures", () => {
    const exporter = makeExporter("boom", {
      export: () => {
        throw new Error("fail");
      },
    });
    const registry = createMetricsRegistry({ exporters: [exporter], maxRetainedFailures: 2 });
    registry.counter("c", 1);
    registry.counter("c", 1);
    registry.counter("c", 1);
    expect(registry.failures()).toHaveLength(2);
  });

  it("respects sampling policy to drop events", () => {
    const exporter = makeExporter("a");
    const registry = createMetricsRegistry({
      exporters: [exporter],
      sampling: { shouldSample: () => false },
    });
    registry.counter("c", 1);
    expect(exporter.export).not.toHaveBeenCalled();
  });

  it("dispose calls flush then shutdown on each exporter and clears the list", async () => {
    const calls: string[] = [];
    const exporter = makeExporter("a", {
      flush: () => {
        calls.push("flush");
      },
      shutdown: () => {
        calls.push("shutdown");
      },
    });
    const registry = createMetricsRegistry({ exporters: [exporter] });
    const result = await registry.dispose();
    expect(result.ok).toBe(true);
    expect(calls).toEqual(["flush", "shutdown"]);
    expect(registry.list()).toHaveLength(0);
    expect(registry.isDisposed).toBe(true);
  });

  it("dispose is idempotent", async () => {
    const registry = createMetricsRegistry();
    const first = await registry.dispose();
    const second = await registry.dispose();
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
  });

  it("dispose records failures from flush/shutdown hooks without throwing", async () => {
    const exporter = makeExporter("a", {
      flush: () => {
        throw new Error("flush fail");
      },
      shutdown: () => Promise.reject(new Error("shutdown fail")),
    });
    const registry = createMetricsRegistry({ exporters: [exporter] });
    await registry.dispose();
    expect(registry.failures().length).toBeGreaterThanOrEqual(1);
  });

  it("dispose skips exporters without flush/shutdown hooks", async () => {
    const exporter = makeExporter("no-hooks");
    const registry = createMetricsRegistry({ exporters: [exporter] });
    await expect(registry.dispose()).resolves.toEqual({ ok: true, value: undefined });
  });
});
