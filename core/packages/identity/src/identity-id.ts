// Vocabulario de identificación del dominio Identity.
// Sólo tipos: sin runtime, sin dependencias externas.

import type { UUID } from "@pelayo2010/types";

/** Identificador de una identidad del Core. */
export type IdentityId = UUID;

/** Referencia mínima a una identidad, sin arrastrar la entidad completa. */
export interface IdentityRef {
  readonly id: IdentityId;
}