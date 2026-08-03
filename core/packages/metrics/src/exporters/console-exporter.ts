// Origen: Nokai Project — `src/core/metrics/exporters/ConsoleExporter.ts`
// L7-40 (`ConsoleExporterOptions`, `ConsoleExporter`).
// Clasificación: implementación de exportador (propiedad de metrics,
// B04_BOUNDARY_RESOLUTION.md §3.5).
//
// Divergencia D-M9: el origen escribía por defecto en `console.debug` (L23-25);
// aquí el `sink` es obligatorio. El Core no realiza I/O implícita: la escritura
// concreta la aporta el consumidor o `@pelayo2010/adapters` (ADR-002).

import type { MetricEvent } from "../metric-event.js";
import type { MetricsExporter } from "../exporter.js";

/** Opciones del exportador de líneas de texto. */
export interface ConsoleExporterOptions {
  readonly id?: string;
  readonly prefix?: string;
  /** Destino de la línea formateada. Obligatorio (sin I/O implícita). */
  readonly sink: (line: string, event: MetricEvent) => void;
}

/** Serializa cada métrica en una línea legible y la entrega al `sink`. */
export class ConsoleExporter implements MetricsExporter {
  public readonly id: string;
  private readonly prefix: string;
  private readonly sink: (line: string, event: MetricEvent) => void;

  constructor(options: ConsoleExporterOptions) {
    this.id = options.id ?? "console";
    this.prefix = options.prefix ?? "[metrics]";
    this.sink = options.sink;
  }

  export(event: MetricEvent): void {
    const tags =
      event.tags === undefined
        ? ""
        : " " +
          Object.entries(event.tags)
            .map(([k, v]) => `${k}=${String(v)}`)
            .join(",");
    this.sink(
      `${this.prefix} ${event.kind} ${event.name}=${event.value}${tags}`,
      event,
    );
  }
}
