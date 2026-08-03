// @pelayo2010/adapters — superficie pública del paquete (Nivel 8 del bootstrap).
//
// Única frontera tecnológica del Core (ADR-002): validación runtime de entrada
// y traducción entre los contratos del Core y el mundo exterior. Toda
// dependencia externa se inyecta como forma estructural; este paquete no
// declara `dependencies` de terceros ni importa ninguna librería concreta
// (IMPORT_RULES R-5, incidencias I-46 e I-47).
// Cero `throw`, cero singletons, cero estado de módulo mutable (ADR-004).

export type { AdapterError, AdapterErrorCode } from "./errors.js";

export type { Validator } from "./validation/validator.js";
export {
  stringValidator,
  numberValidator,
  booleanValidator,
  enumValidator,
  arrayValidator,
  recordValidator,
  objectValidator,
  optional,
} from "./validation/validator.js";

export { parseConfigKey } from "./config/config-key.js";
export {
  createRecordConfigSource,
  createWhitelistConfigSource,
  createEnvConfigSource,
} from "./config/config-source.js";
export type { ResolveConfigOptions } from "./config/config-validation.js";
export { resolveConfigSnapshot } from "./config/config-validation.js";
export { createReadableConfig } from "./config/readable-config.js";

export type { ConsoleLike, ConsoleLogSinkOptions } from "./observability/console-adapters.js";
export { createConsoleLogSink } from "./observability/console-adapters.js";

export { createConsoleMetricLineSink } from "./metrics/console-metrics.js";
export type { HttpTextResponse } from "./metrics/prometheus-http.js";
export { createPrometheusScrapeHandler } from "./metrics/prometheus-http.js";

export type { InstrumentedHandlerOptions } from "./event-bus/instrumentation.js";
export { instrumentEventHandler } from "./event-bus/instrumentation.js";

export type { StorageBucketClient, StorageClient } from "./storage/client-storage-adapter.js";
export { createStoragePortAdapter } from "./storage/client-storage-adapter.js";

export type { RealtimeChannelClient, RealtimeClient } from "./realtime/client-realtime-adapter.js";
export { createRealtimePortAdapter } from "./realtime/client-realtime-adapter.js";

export type { PoseDetectorClient } from "./vision/detector-vision-adapter.js";
export {
  createVisionPortAdapter,
  toVisionDetectionResult,
} from "./vision/detector-vision-adapter.js";

export type {
  NotificationTransport,
  TransportDeliveryPortOptions,
  NotificationRecorder,
} from "./notifications/delivery-adapters.js";
export {
  createTransportDeliveryPort,
  createRecordingLogPort,
} from "./notifications/delivery-adapters.js";
