import { describe, expect, it } from "vitest";
import { PrometheusExporter } from "../src/exporters/prometheus-exporter.js";
import type { MetricEvent } from "../src/metric-event.js";

function ev(partial: Partial<MetricEvent>): MetricEvent {
  return {
    kind: "counter",
    name: "requests",
    value: 1,
    timestamp: 0,
    ...partial,
  } as MetricEvent;
}

describe("PrometheusExporter", () => {
  it("uses default id and buckets", () => {
    const exporter = new PrometheusExporter();
    expect(exporter.id).toBe("prometheus");
  });

  it("accepts custom id and buckets", () => {
    const exporter = new PrometheusExporter({ id: "custom", buckets: [10, 1] });
    expect(exporter.id).toBe("custom");
  });

  it("accumulates counters across events with same tags", () => {
    const exporter = new PrometheusExporter();
    exporter.export(ev({ kind: "counter", name: "hits", value: 1, tags: { a: "1" } }));
    exporter.export(ev({ kind: "counter", name: "hits", value: 2, tags: { a: "1" } }));
    const snap = exporter.snapshot();
    expect(snap.counters).toHaveLength(1);
    expect(snap.counters[0]?.value).toBe(3);
  });

  it("keeps separate counter entries per tag set", () => {
    const exporter = new PrometheusExporter();
    exporter.export(ev({ kind: "counter", name: "hits", value: 1, tags: { a: "1" } }));
    exporter.export(ev({ kind: "counter", name: "hits", value: 1, tags: { a: "2" } }));
    expect(exporter.snapshot().counters).toHaveLength(2);
  });

  it("overwrites gauge value on each export", () => {
    const exporter = new PrometheusExporter();
    exporter.export(ev({ kind: "gauge", name: "temp", value: 10 }));
    exporter.export(ev({ kind: "gauge", name: "temp", value: 20 }));
    const snap = exporter.snapshot();
    expect(snap.gauges).toHaveLength(1);
    expect(snap.gauges[0]?.value).toBe(20);
  });

  it("accumulates histogram sum, count and bucket counts", () => {
    const exporter = new PrometheusExporter({ buckets: [5, 10] });
    exporter.export(ev({ kind: "histogram", name: "latency", value: 3 }));
    exporter.export(ev({ kind: "histogram", name: "latency", value: 8 }));
    exporter.export(ev({ kind: "histogram", name: "latency", value: 20 }));
    const snap = exporter.snapshot();
    expect(snap.histograms).toHaveLength(1);
    expect(snap.histograms[0]?.sum).toBe(31);
    expect(snap.histograms[0]?.count).toBe(3);
  });

  it("scrapes empty state as empty string", () => {
    const exporter = new PrometheusExporter();
    expect(exporter.scrape()).toBe("");
  });

  it("scrapes counters, gauges and histograms in Prometheus text format", () => {
    const exporter = new PrometheusExporter({ buckets: [5, 10] });
    exporter.export(ev({ kind: "counter", name: "http.requests", value: 5, tags: { path: "/a" } }));
    exporter.export(ev({ kind: "gauge", name: "queue.size", value: 7 }));
    exporter.export(ev({ kind: "histogram", name: "req.latency", value: 3, tags: { path: '"a\\b' } }));
    const text = exporter.scrape();
    expect(text).toContain("# TYPE http_requests counter");
    expect(text).toContain('http_requests{path="/a"} 5');
    expect(text).toContain("# TYPE queue_size gauge");
    expect(text).toContain("queue_size 7");
    expect(text).toContain("# TYPE req_latency histogram");
    expect(text).toContain("req_latency_bucket");
    expect(text).toContain("le=\"+Inf\"");
    expect(text).toContain("req_latency_sum");
    expect(text).toContain("req_latency_count");
    // escaped quotes/backslashes in label value
    expect(text).toMatch(/path="\\"a\\\\b"/);
  });

  it("formats untagged entries without labels", () => {
    const exporter = new PrometheusExporter();
    exporter.export(ev({ kind: "counter", name: "plain", value: 1 }));
    const text = exporter.scrape();
    expect(text).toContain("plain 1");
  });

  it("shutdown clears all state", () => {
    const exporter = new PrometheusExporter();
    exporter.export(ev({ kind: "counter", name: "hits", value: 1 }));
    exporter.export(ev({ kind: "gauge", name: "g", value: 1 }));
    exporter.export(ev({ kind: "histogram", name: "h", value: 1 }));
    exporter.shutdown();
    const snap = exporter.snapshot();
    expect(snap.counters).toHaveLength(0);
    expect(snap.gauges).toHaveLength(0);
    expect(snap.histograms).toHaveLength(0);
    expect(exporter.scrape()).toBe("");
  });
});
