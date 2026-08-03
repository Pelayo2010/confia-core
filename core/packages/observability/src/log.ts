// Origen: Nokai Project — `src/core/framework/logger.ts` L9-27.
// Propietario semántico: `@pelayo2010/observability` (B04 §3.4, criterio C-4).
// Clasificación: contrato (tipos e interfaces puras).
//
// Solo contrato: ninguna escritura de log, ninguna `console`, ningún I/O.
// Los adaptadores concretos (consola, edge function, telemetría) son de
// `@pelayo2010/adapters` (ADR-002).

/** Severidad de un registro. */
export type LogLevel = "debug" | "info" | "warn" | "error";

/** Campos estructurados asociados a un registro. */
export type LogFields = Readonly<Record<string, unknown>>;

/** Contrato de logging del Core. Consumido por `kernel` y `runtime`. */
export interface KernelLogger {
  debug(message: string, fields?: LogFields): void;
  info(message: string, fields?: LogFields): void;
  warn(message: string, fields?: LogFields): void;
  error(message: string, fields?: LogFields): void;
  /** Devuelve un logger hijo con campos por defecto heredados. */
  child(bindings: LogFields): KernelLogger;
}

/** Sink de destino de los registros. Lo aporta el consumidor. */
export type LogSink = (level: LogLevel, message: string, fields: LogFields) => void;

/** Opciones de construcción de un `KernelLogger`. */
export interface KernelLoggerOptions {
  /** Sink personalizado; por defecto no hace nada. */
  readonly sink?: LogSink;
  /** Campos base heredables (para `.child()`). */
  readonly bindings?: LogFields;
}
