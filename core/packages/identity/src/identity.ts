// Origen: Nokai Project — `src/core/identity/identityPort.ts` (`CoreIdentity`).
// Clasificación: entidad (identidad propia = `id`). Propietario semántico:
// `identity`, raíz de la jerarquía de ADR-003.
//
// Sin runtime, sin validación (ADR-002: la validación vive en `adapters`).

import type { ISODateString } from "@pelayo2010/types";
import type { IdentityId } from "./identity-id.js";
import type { CoreRole } from "./role.js";

/** Estado de una identidad en el Core. */
export type IdentityStatus = "active" | "suspended" | "deleted";

/** Datos descriptivos de la identidad. Value object, sin identidad propia. */
export interface IdentityProfile {
  readonly displayName?: string;
  readonly locale?: string;
}

/** Entidad raíz del dominio Identity. */
export interface CoreIdentity {
  readonly id: IdentityId;
  readonly status: IdentityStatus;
  readonly roles: readonly CoreRole[];
  readonly profile?: IdentityProfile;
  readonly createdAt?: ISODateString;
  readonly updatedAt?: ISODateString;
}