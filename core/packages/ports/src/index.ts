// @pelayo2010/ports — superficie pública del paquete (Nivel 2).
//
// Contratos de comportamiento del Core: sólo interfaces y firmas.
// Única dependencia permitida: `@pelayo2010/types`. Cero runtime, cero externos.

export type {
  PortResult,
  SortDirection,
  PageRequest,
  Page,
  Subscription,
  PortToken,
  ActorId,
} from "./common.js";
export type {
  IdentityPort,
  AuthenticationCredentials,
  AuthenticationPort,
  AuthorizationQuery,
  AuthorizationPort,
} from "./identity.port.js";
export type {
  RelationshipAuthorizationQuery,
  RelationshipAuthorizationPort,
} from "./relationship-authorization.port.js";
export type {
  SessionQuery,
  SessionRepositoryPort,
} from "./session-repository.port.js";
export type {
  StorageObjectRef,
  StorageObjectMetadata,
  StorageUploadOptions,
  StoragePort,
} from "./storage.port.js";
export type {
  RealtimeMessage,
  RealtimeListener,
  RealtimePort,
} from "./realtime.port.js";
export type {
  VisionPort,
  JointCueQuery,
  JointCuePort,
} from "./vision.port.js";
