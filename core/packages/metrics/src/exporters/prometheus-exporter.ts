// Origen: Nokai Project — `src/core/metrics/exporters/PrometheusExporter.ts`
// L16-148 (`DEFAULT_BUCKETS`, helpers de formato, `PrometheusExporterOptions`,
// `PrometheusExporter`).
// Clasificación: implementación de exportador (propiedad de metrics,
// B04_BOUNDARY_RESOLUTION.md §3.5).
//
// No abre servidor HTTP: `scrape()` devuelve el texto de exposición para que un
// adaptador externo lo publique (ADR-002, frontera en `@pelayo2010/adapters`).

import type { MetricEvent, MetricTags } from "../metric-event.js";
import type { MetricsExporter } from "../exporter.js";

const DEFAULT_BUCKETS = [5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000];

interface HistogramState {
  readonly buckets: readonly number[];
  readonly counts: number[];
  sum: number;
  count: number;
}

interface ScalarEntry {
  readonly name: string;
  readonly tags?: MetricTags;
  value: number;
}

interface HistogramEntry {
  readonly name: string;
  readonly tags?: MetricTags;
  readonly state: HistogramState;
}

function tagsKey(tags?: MetricTags): string {
  if (tags === undefined) return "";
  return Object.keys(tags)
    .sort()
    .map((k) => `${k}=${String(tags[k])}`)
    .join(",");
}

function formatLabels(
  tags?: MetricTags,
  extra?: Readonly<Record<string, string>>,
): string {
  const merged: Record<string, string> = {};
  if (tags !== undefined) {
    for (const k of Object.keys(tags)) merged[k] = String(tags[k]);
  }
  if (extra !== undefined) {
    for (const k of Object.keys(extra)) merged[k] = extra[k] ?? "";
  }
  const keys = Object.keys(merged).sort();
  if (keys.length === 0) return "";
  const body = keys
    .map((k) => `${k}="${(merged[k] ?? "").replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`)
    .join(",");
  return `{${body}}`;
}

function safeName(name: string): string {
  return name.replace(/[^a-zA-Z0-9_:]/g, "_");
}

/** Opciones del exportador Prometheus. */
export interface PrometheusExporterOptions {
  readonly id?: string;
  readonly buckets?: readonly number[];
}

/** Instantánea inmutable del estado agregado. */
export interface PrometheusSnapshot {
  readonly counters: ReadonlyArray<{
    readonly name: string;
    readonly tags?: MetricTags;
    readonly value: number;
  }>;
  readonly gauges: ReadonlyArray<{
    readonly name: string;
    readonly tags?: MetricTags;
    readonly value: number;
  }>;
  readonly histograms: ReadonlyArray<{
    readonly name: string;
    readonly tags?: MetricTags;
    readonly sum: number;
    readonly count: number;
  }>;
}

/** Agrega en memoria y serializa en formato de exposición Prometheus. */
export class PrometheusExporter implements MetricsExporter {
  public readonly id: string;
  private readonly buckets: readonly number[];
  private readonly counters = new Map<string, ScalarEntry>();
  private readonly gauges = new Map<string, ScalarEntry>();
  private readonly histograms = new Map<string, HistogramEntry>();

  constructor(options: PrometheusExporterOptions = {}) {
    this.id = options.id ?? "prometheus";
    this.buckets = [...(options.buckets ?? DEFAULT_BUCKETS)].sort((a, b) => a - b);
  }

  export(event: MetricEvent): void {
    const key = `${event.name}|${tagsKey(event.tags)}`;
    if (event.kind === "counter") {
      const previous = this.counters.get(key);
      if (previous !== undefined) previous.value += event.value;
      else {
        this.counters.set(key, {
          name: event.name,
          tags: event.tags,
          value: event.value,
        });
      }
      return;
    }
    if (event.kind === "gauge") {
      this.gauges.set(key, {
        name: event.name,
        tags: event.tags,
        value: event.value,
      });
      return;
    }
    let entry = this.histograms.get(key);
    if (entry === undefined) {
      entry = {
        name: event.name,
        tags: event.tags,
        state: {
          buckets: [...this.buckets],
          counts: new Array<number>(this.buckets.length).fill(0),
          sum: 0,
          count: 0,
        },
      };
      this.histograms.set(key, entry);
    }
    entry.state.sum += event.value;
    entry.state.count += 1;
    for (let i = 0; i < entry.state.buckets.length; i += 1) {
      const bucket = entry.state.buckets[i];
      if (bucket !== undefined && event.value <= bucket) {
        entry.state.counts[i] = (entry.state.counts[i] ?? 0) + 1;
      }
    }
  }

  /** Texto de exposición Prometheus del estado actual. */
  scrape(): string {
    const lines: string[] = [];
    for (const counter of this.counters.values()) {
      const n = safeName(counter.name);
      lines.push(`# TYPE ${n} counter`);
      lines.push(`${n}${formatLabels(counter.tags)} ${counter.value}`);
    }
    for (const gauge of this.gauges.values()) {
      const n = safeName(gauge.name);
      lines.push(`# TYPE ${n} gauge`);
      lines.push(`${n}${formatLabels(gauge.tags)} ${gauge.value}`);
    }
    for (const histogram of this.histograms.values()) {
      const n = safeName(histogram.name);
      lines.push(`# TYPE ${n} histogram`);
      for (let i = 0; i < histogram.state.buckets.length; i += 1) {
        const labels = formatLabels(histogram.tags, {
          le: String(histogram.state.buckets[i]),
        });
        lines.push(`${n}_bucket${labels} ${histogram.state.counts[i] ?? 0}`);
      }
      lines.push(
        `${n}_bucket${formatLabels(histogram.tags, { le: "+Inf" })} ${histogram.state.count}`,
      );
      lines.push(`${n}_sum${formatLabels(histogram.tags)} ${histogram.state.sum}`);
      lines.push(`${n}_count${formatLabels(histogram.tags)} ${histogram.state.count}`);
    }
    return lines.length === 0 ? "" : `${lines.join("\n")}\n`;
  }

  /** Instantánea estructurada del estado agregado. */
  snapshot(): PrometheusSnapshot {
    return {
      counters: [...this.counters.values()].map((c) => ({ ...c })),
      gauges: [...this.gauges.values()].map((g) => ({ ...g })),
      histograms: [...this.histograms.values()].map((h) => ({
        name: h.name,
        tags: h.tags,
        sum: h.state.sum,
        count: h.state.count,
      })),
    };
  }

  shutdown(): void {
    this.counters.clear();
    this.gauges.clear();
    this.histograms.clear();
  }
}
