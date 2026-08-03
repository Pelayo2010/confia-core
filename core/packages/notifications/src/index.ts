// @pelayo2010/notifications — superficie pública del paquete (Nivel 7).
//
// Propietario semántico del dominio Notifications (ADR-003): clasificación de
// prioridad, enrutado a canales lógicos, deduplicación/throttle/merge y los
// puertos de entrega y registro. No conoce transporte alguno (push, email,
// SMTP, FCM, APNs, WebPush, HTTP…): eso vive en `@pelayo2010/adapters`.
// Cero validación runtime (ADR-002), cero excepciones (ADR-004), cero externos.
// Depende únicamente de `@pelayo2010/types`.

export type {
  NotificationTier,
  NotificationChannel,
  NotificationKind,
  NotificationSourceMessage,
  NotificationPayload,
} from "./types.js";

export type { NotificationError, NotificationErrorCode } from "./errors.js";

export type {
  NotificationDeliveryOutcome,
  NotificationDeliveryPort,
  NotificationLogPort,
  NotificationDebugPort,
  NotificationDebugEvent,
} from "./ports.js";

export type { BuildPayloadOptions } from "./routing.js";
export {
  classifyPriority,
  decideChannels,
  buildNotificationPayload,
  isDispatchable,
} from "./routing.js";

export type {
  OptimizerConfig,
  OptimizerDecision,
  OptimizerDecisionReason,
  OptimizerStats,
  OptimizerState,
  EvaluateInput,
} from "./optimizer.js";
export {
  DEFAULT_OPTIMIZER_CONFIG,
  createOptimizerState,
  optimizerStats,
  evaluateDelivery,
} from "./optimizer.js";

export type { SeenMessages, DispatchReport } from "./dispatch.js";
export {
  SEEN_MESSAGES_CAP,
  MEDIUM_DELAY_MS,
  createSeenMessages,
  rememberMessage,
  shouldDeferMedium,
  preemptsPendingMedium,
  dispatchNotification,
  cancelNotification,
} from "./dispatch.js";
