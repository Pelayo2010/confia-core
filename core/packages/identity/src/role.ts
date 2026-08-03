// Origen: Nokai Project — `src/core/identity/identityPort.ts` (`CoreRole`).
// Clasificación: value object. Propietario semántico: `identity`.
//
// El rol se mantiene en `identity` porque el origen lo declara dentro del
// módulo `identity` y porque la jerarquía de ADR-003 sólo admite aristas
// descendentes: `authorization` puede importar `identity`, nunca al revés.
// `identity` NO define políticas de autorización: eso pertenece a
// `authorization` y queda fuera de este paquete.

/** Nombre de rol asignable a una identidad. Catálogo abierto por diseño. */
export type CoreRoleName = string;

/** Rol atribuido a una identidad. Value object: sin identidad propia. */
export interface CoreRole {
  readonly name: CoreRoleName;
}