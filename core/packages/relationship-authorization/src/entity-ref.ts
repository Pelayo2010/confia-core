// Origen: Nokai Project — `src/core/identity/relationshipAuthorizationPort.ts`
// (`EntityRef`, helper `sameEntity`).
//
// Clasificación: value object (referencia a la entidad sobre la que se concede
// acceso). Propietario semántico: `relationship-authorization` — el origen lo
// declara dentro del fichero de la autorización v2 y no aparece en ningún otro
// módulo del Core (ADR-003).
//
// Sólo tipos: sin runtime, sin validación (ADR-002).

/** Tipo de entidad, vocabulario abierto. El Core nunca lo interpreta. */
export type EntityType = string;

/** Identificador opaco de la entidad dentro de su tipo. */
export type EntityId = string;

/**
 * Referencia a una entidad concreta del anfitrión (atleta, equipo, sesión…).
 * Value object: sin identidad propia, comparable por valor.
 */
export interface EntityRef {
  readonly type: EntityType;
  readonly id: EntityId;
}