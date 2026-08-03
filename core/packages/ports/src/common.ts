// Vocabulario estructural mínimo compartido por las firmas de los puertos.
// Sólo tipos: sin runtime, sin dependencias externas (ADR-002, ADR-005).
// No define modelos de dominio: éstos pertenecen a su paquete dueño (ADR-003)
// y llegan a las firmas como parámetros genéricos.

import type { AsyncResult, UUID } from "@pelayo2010/types";

/** Resultado asíncrono estándar de toda operación de puerto (ADR-004). */
export type PortResult<T> = AsyncResult<T>;

/** Sentido de ordenación. */
export type SortDirection = "asc" | "desc";

/** Petición de página basada en cursor opaco. */
export interface PageRequest {
  readonly limit?: number;
  readonly cursor?: string;
}

/** Página de resultados. */
export interface Page<T> {
  readonly items: readonly T[];
  readonly nextCursor?: string;
}

/** Cancelación de una suscripción. Firma, no implementación. */
export interface Subscription {
  readonly unsubscribe: () => void;
}

declare const portToken: unique symbol;

/** Token de inyección tipado para resolver la implementación de un puerto. */
export interface PortToken<TPort> {
  readonly [portToken]: TPort;
  readonly name: string;
}

/** Identificador de actor usado transversalmente por los puertos. */
export type ActorId = UUID;