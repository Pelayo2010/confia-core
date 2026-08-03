// Origen: Nokai Project — `src/core/identity/identityPort.ts` L37-46
// (`SignUpMetadata`, firmas `signIn` / `signUp`).
// Clasificación: value objects del dominio Authentication.
//
// Sólo tipos: la validación de forma (formato de correo, fortaleza de la
// contraseña) pertenece a `adapters` por ADR-002.

import type { JsonValue } from "@pelayo2010/types";

/** Identificador de acceso (en el origen, la dirección de correo). */
export type AuthIdentifier = string;

/** Secreto de acceso. Nunca se persiste ni se registra en el Core. */
export type AuthSecret = string;

/** Credenciales de inicio de sesión. Value object. */
export interface EmailPasswordCredentials {
  readonly identifier: AuthIdentifier;
  readonly secret: AuthSecret;
}

/** Metadatos opacos aportados en el alta. El Core no los interpreta. */
export interface SignUpMetadata {
  readonly [key: string]: JsonValue;
}

/** Petición de alta de una nueva identidad autenticable. Value object. */
export interface SignUpRequest {
  readonly credentials: EmailPasswordCredentials;
  readonly metadata?: SignUpMetadata;
}