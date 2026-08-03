// Origen: Nokai Project — escrituras directas a `console.*` repartidas por el
// framework. El Core no escribe (IMPORT_RULES R-5, ADR-002): la consola es un
// destino de frontera y se inyecta como `ConsoleLike`.

import type { LogFields, LogLevel, LogSink } from "@pelayo2010/observability";

/** Forma estructural mínima de una consola. No se importa ningún global. */
export interface ConsoleLike {
  debug(message: string, fields?: LogFields): void;
  info(message: string, fields?: LogFields): void;
  warn(message: string, fields?: LogFields): void;
  error(message: string, fields?: LogFields): void;
}

/** Opciones del sink de consola. */
export interface ConsoleLogSinkOptions {
  readonly console: ConsoleLike;
  /** Nivel mínimo emitido; por defecto `debug`. */
  readonly minLevel?: LogLevel;
  readonly prefix?: string;
}

const ORDER: Readonly<Record<LogLevel, number>> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

/** `LogSink` que escribe en la consola inyectada, filtrando por nivel. */
export function createConsoleLogSink(options: ConsoleLogSinkOptions): LogSink {
  const min = ORDER[options.minLevel ?? "debug"];
  const prefix = options.prefix ?? "";
  return (level, message, fields) => {
    if (ORDER[level] < min) return;
    const line = prefix.length > 0 ? `${prefix} ${message}` : message;
    options.console[level](line, fields);
  };
}