// Destino de consola para `ConsoleExporter` de `@pelayo2010/metrics`, cuyo `sink`
// es obligatorio precisamente porque el Core no hace I/O implícita
// (divergencia D-M9 de `IMPLEMENTATION_METRICS_V1.md`).

import type { MetricEvent } from "@pelayo2010/metrics";
import type { ConsoleLike } from "../observability/console-adapters.js";

/** Sink de líneas de métrica hacia la consola inyectada. */
export function createConsoleMetricLineSink(
  target: ConsoleLike,
): (line: string, event: MetricEvent) => void {
  return (line, event) => {
    target.debug(line, { kind: event.kind, name: event.name, value: event.value });
  };
}