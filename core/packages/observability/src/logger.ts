// Origen: Nokai Project — `src/core/framework/logger.ts` L29-58
// (`NOOP_SINK`, `createKernelLogger`, `NOOP_LOGGER`).
// Propietario semántico: `@pelayo2010/observability` (B04 §3.4).
// Clasificación: helper puro + noop.
//
// Sin estado de módulo mutable, sin I/O y determinista: si no se inyecta
// `sink`, ninguna llamada produce efecto observable alguno.

import type { KernelLogger, KernelLoggerOptions, LogFields, LogLevel, LogSink } from "./log.js";

const NOOP_SINK: LogSink = () => {
  /* noop */
};

/**
 * Construye un logger que delega en el `sink` inyectado. Sin `sink` el logger
 * es un noop puro.
 */
export function createKernelLogger(options: KernelLoggerOptions = {}): KernelLogger {
  const sink = options.sink ?? NOOP_SINK;
  const baseBindings: LogFields = options.bindings ?? {};

  const emit = (level: LogLevel, message: string, fields?: LogFields): void => {
    if (fields !== undefined && Object.keys(baseBindings).length > 0) {
      sink(level, message, { ...baseBindings, ...fields });
    } else if (fields !== undefined) {
      sink(level, message, fields);
    } else {
      sink(level, message, baseBindings);
    }
  };

  return {
    debug: (m, f) => {
      emit("debug", m, f);
    },
    info: (m, f) => {
      emit("info", m, f);
    },
    warn: (m, f) => {
      emit("warn", m, f);
    },
    error: (m, f) => {
      emit("error", m, f);
    },
    child: (bindings) => createKernelLogger({ sink, bindings: { ...baseBindings, ...bindings } }),
  };
}

/** Logger noop compartido; sin estado, seguro para uso concurrente. */
export const NOOP_LOGGER: KernelLogger = createKernelLogger();
