// Origen: Nokai Project — `src/core/metrics/exporters/OpenTelemetryExporter.ts`
// L12-82 (`OTelCounter`, `OTelUpDownCounter`, `OTelHistogram`, `OTelMeterLike`,
// `OpenTelemetryExporterOptions`, `OpenTelemetryExporter`).
// Clasificación: implementación de exportador (propiedad de metrics,
// B04_BOUNDARY_RESOLUTION.md §3.5).
//
// Divergencia D-M10: el constructor lanzaba `TypeError` si faltaba el `meter`
// (L42); el requisito queda expresado en el tipo y se elimina el `throw`
// (ADR-004). Se mantiene la inyección del `meter` para no introducir
// dependencias runtime en el Core (ADR-002).

import type { MetricEvent, MetricTags } from "../metric-event.js";
import type { MetricsExporter } from "../exporter.js";

/** Subconjunto mínimo de un contador OpenTelemetry. */
export interface OTelCounter {
  add(value: number, attributes?: MetricTags): void;
}

/** Subconjunto mínimo de un up-down counter OpenTelemetry. */
export interface OTelUpDownCounter {
  add(value: number, attributes?: MetricTags): void;
}

/** Subconjunto mínimo de un histograma OpenTelemetry. */
export interface OTelHistogram {
  record(value: number, attributes?: MetricTags): void;
}

/** Subconjunto mínimo de un `Meter` inyectado por el consumidor. */
export interface OTelMeterLike {
  createCounter(name: string): OTelCounter;
  createUpDownCounter(name: string): OTelUpDownCounter;
  createHistogram(name: string): OTelHistogram;
}

/** Opciones del exportador OpenTelemetry. */
export interface OpenTelemetryExporterOptions {
  readonly id?: string;
  readonly meter: OTelMeterLike;
}

/** Adaptador delgado sobre un `Meter` compatible. */
export class OpenTelemetryExporter implements MetricsExporter {
  public readonly id: string;
  private readonly meter: OTelMeterLike;
  private readonly counters = new Map<string, OTelCounter>();
  private readonly gauges = new Map<string, OTelUpDownCounter>();
  private readonly histograms = new Map<string, OTelHistogram>();
  /** Último valor por (name+tags): simula gauge sobre up-down counter. */
  private readonly gaugeLastValue = new Map<string, number>();

  constructor(options: OpenTelemetryExporterOptions) {
    this.id = options.id ?? "opentelemetry";
    this.meter = options.meter;
  }

  export(event: MetricEvent): void {
    if (event.kind === "counter") {
      let counter = this.counters.get(event.name);
      if (counter === undefined) {
        counter = this.meter.createCounter(event.name);
        this.counters.set(event.name, counter);
      }
      counter.add(event.value, event.tags);
      return;
    }
    if (event.kind === "histogram") {
      let histogram = this.histograms.get(event.name);
      if (histogram === undefined) {
        histogram = this.meter.createHistogram(event.name);
        this.histograms.set(event.name, histogram);
      }
      histogram.record(event.value, event.tags);
      return;
    }
    let gauge = this.gauges.get(event.name);
    if (gauge === undefined) {
      gauge = this.meter.createUpDownCounter(event.name);
      this.gauges.set(event.name, gauge);
    }
    const key = `${event.name}|${JSON.stringify(event.tags ?? {})}`;
    const previous = this.gaugeLastValue.get(key) ?? 0;
    gauge.add(event.value - previous, event.tags);
    this.gaugeLastValue.set(key, event.value);
  }

  shutdown(): void {
    this.counters.clear();
    this.gauges.clear();
    this.histograms.clear();
    this.gaugeLastValue.clear();
  }
}
