// Origen: Nokai Project — `src/core/identity/relationshipAuthorizationPort.ts`
// (helpers puros `sameEntity`, `normalizeScope`, `isGrantActive`,
// `grantMatchesQuery`, `evaluatePermission`).
//
// Clasificación: política de dominio / helpers puros. Único módulo del paquete
// que emite JavaScript; la emisión queda justificada porque el origen los
// declara como lógica pura del Core (equivalente a `core/vision`, «matemática
// pura» según `SOURCE_READ_N1_NOKAI_PROJECT.md` §2) y su eliminación
// trasladaría la decisión de autorización a los adaptadores.
//
// Invariantes respetados: funciones puras, sin estado, sin reloj del sistema
// (`now` siempre explícito), sin excepciones (ADR-004), sin validación de
// entrada (ADR-002), sin dependencias externas.

import type { Timestamp } from "@pelayo2010/types";
import type { EntityRef } from "./entity-ref.js";
import type { PermissionGrant, PermissionScope } from "./grant.js";
import type { PermissionQuery, RelationshipDecision } from "./query.js";

/** Igualdad por valor de dos referencias de entidad. */
export function sameEntity(a: EntityRef, b: EntityRef): boolean {
  return a.type === b.type && a.id === b.id;
}

/** Normaliza el ámbito: `undefined` y `null` son el mismo «sin ámbito». */
export function normalizeScope(
  scope: PermissionScope | null | undefined,
): PermissionScope | null {
  return scope ?? null;
}

/** Coincidencia de ámbitos: una concesión sin ámbito cubre cualquier ámbito. */
export function scopeMatches(
  grantScope: PermissionScope | null | undefined,
  queryScope: PermissionScope | null | undefined,
): boolean {
  const granted = normalizeScope(grantScope);
  return granted === null || granted === normalizeScope(queryScope);
}

/** Vigencia de una concesión en el instante `at` (no revocada, no expirada). */
export function isGrantActive(grant: PermissionGrant, at: Timestamp): boolean {
  if (grant.revokedAt != null) return false;
  if (grant.expiresAt != null && grant.expiresAt <= at) return false;
  return grant.grantedAt <= at;
}

/** ¿Esta concesión satisface la consulta en el instante `at`? */
export function grantMatchesQuery(
  grant: PermissionGrant,
  query: PermissionQuery,
  at: Timestamp,
): boolean {
  return (
    grant.actorId === query.actorId &&
    grant.permission === query.permission &&
    sameEntity(grant.subject, query.subject) &&
    scopeMatches(grant.scope, query.scope) &&
    isGrantActive(grant, at)
  );
}

/**
 * Evalúa una consulta contra un conjunto de concesiones ya recuperadas.
 * No accede a infraestructura: las concesiones las aporta el adaptador.
 */
export function evaluatePermission(
  grants: readonly PermissionGrant[],
  query: PermissionQuery,
  at: Timestamp,
): RelationshipDecision {
  for (const grant of grants) {
    if (grantMatchesQuery(grant, query, at)) {
      return {
        allowed: true,
        matchedGrant: { id: grant.id, permission: grant.permission },
      };
    }
  }
  return { allowed: false };
}