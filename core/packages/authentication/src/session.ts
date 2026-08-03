// Origen: Nokai Project — `src/core/identity/identityPort.ts` L20-25 (`CoreSession`).
// Clasificación: entidad de sesión de autenticación (identidad derivada de la
// identidad autenticada + credencial temporal). Propietario semántico:
// `authentication` (resolución de la incidencia I-01, ver informe de nivel 4).
//
// Sólo tipos: sin runtime, sin validación (ADR-002), sin DTOs (ADR-001).

import type { Timestamp } from "@pelayo2010/types";
import type { IdentityRef } from "@pelayo2010/identity";

/**
 * Credencial de acceso emitida por el proveedor. Opaca para el Core: no se
 * interpreta, no se decodifica, no se valida aquí.
 */
export type AccessToken = string;

/** Instante de caducidad de la sesión, o `null` si el proveedor no lo expone. */
export type SessionExpiry = Timestamp | null;

/**
 * Sesión de autenticación activa.
 *
 * No confundir con la sesión de entrenamiento (`UniversalSession`), cuyo
 * propietario semántico es el paquete `session`.
 */
export interface CoreSession {
  readonly identity: IdentityRef;
  readonly accessToken: AccessToken | null;
  readonly expiresAt: SessionExpiry;
}

/** Estado observable de la autenticación del actor actual. */
export type AuthenticationStatus = "authenticated" | "anonymous";