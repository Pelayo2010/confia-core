// Enlace del dominio Identity con su contrato de comportamiento.
// No define puertos nuevos: fija el parámetro genérico de `@pelayo2010/ports`
// con la entidad cuyo propietario semántico es este paquete (ADR-003).

import type { IdentityPort } from "@pelayo2010/ports";
import type { CoreIdentity } from "./identity.js";

/** `IdentityPort` resuelto sobre la entidad `CoreIdentity`. */
export type CoreIdentityPort = IdentityPort<CoreIdentity>;