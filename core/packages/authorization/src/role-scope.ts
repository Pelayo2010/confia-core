// Origen: Nokai Project — `src/core/identity/identityPort.ts` L48-52
// (`CoreRole { role: string; scope?: string | null }`).
//
// Clasificación: value object. Propietario semántico: `authorization`
// (el ámbito sólo tiene sentido al decidir una autorización; el nombre del rol
// portado por la identidad ya vive en `@pelayo2010/identity` por ADR-003).
//
// Sólo tipos: sin runtime, sin validación (ADR-002).

import type { CoreRole, CoreRoleName } from "@pelayo2010/identity";

/** Ámbito opaco de aplicación de un rol. El Core nunca lo interpreta. */
export type RoleScope = string;

/**
 * Rol con ámbito de aplicación. Refina el value object `CoreRole` de
 * `@pelayo2010/identity` sin modificarlo (arista descendente permitida).
 * `scope: null` o ausente = rol sin restricción de ámbito.
 */
export interface ScopedRole extends CoreRole {
  readonly scope?: RoleScope | null;
}

/** Conjunto de roles atribuidos a un actor. */
export type RoleSet = readonly ScopedRole[];

/** Nombre de rol tal y como lo declara `identity`. Reexpuesto por comodidad. */
export type RoleName = CoreRoleName;