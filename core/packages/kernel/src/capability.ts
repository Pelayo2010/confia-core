// Origen: Nokai Project — `src/core/framework/capabilities/types.ts` L10-39
// y `capabilities/` (`CapabilityRegistry`, `CapabilityResolver`, instanciados
// en `Kernel.ts` L66-67).
// Clasificación: contrato + helper puro (`toCapabilityKey`).
//
// Divergencia D-K3: en el origen `CapabilityRegistry` y `CapabilityResolver`
// son clases con `Map` interno y `throw`. Aquí se migran como **interfaces**:
// el contrato pertenece a `kernel` (B04 §3.2) y la implementación con estado
// mutable pertenece a `runtime` (criterio C-3, regla de desempate B04 §2).
// Las operaciones devuelven `Result` en lugar de lanzar (ADR-004).

import type { Branded, Result } from "@pelayo2010/types";
import type { KernelError } from "./errors.js";
import type { SemVer } from "./version.js";

/** Identificador de una capacidad. */
export type CapabilityId = Branded<string, "CapabilityId">;

/** Versión de una capacidad. */
export type CapabilityVersion = SemVer;

/** Clave interna del registro: `id@version.raw`. */
export type CapabilityKey = Branded<string, "CapabilityKey">;

/** Metadatos declarativos de una capacidad. */
export interface CapabilityDescriptor {
  readonly id: CapabilityId;
  readonly version: CapabilityVersion;
  readonly title: string;
  readonly description?: string;
  readonly tags?: readonly string[];
}

/** Ejecutor de una capacidad. Firma, no implementación. */
export interface CapabilityProvider<TInput = unknown, TOutput = unknown> {
  invoke(input: TInput): TOutput | Promise<TOutput>;
}

/** Unidad de composición registrable en el Kernel. */
export interface Capability<TInput = unknown, TOutput = unknown> {
  readonly descriptor: CapabilityDescriptor;
  readonly provider: CapabilityProvider<TInput, TOutput>;
}

/** Opciones de registro de una capacidad. */
export interface RegisterOptions {
  readonly overwrite?: boolean;
}

/** Composición pura de la clave de registro. Sin estado, sin I/O. */
export function toCapabilityKey(
  id: CapabilityId,
  version: CapabilityVersion,
): CapabilityKey {
  return `${id}@${version.raw}` as CapabilityKey;
}

/** Contrato del registro de capacidades del Kernel. */
export interface CapabilityRegistry {
  register<TInput, TOutput>(
    capability: Capability<TInput, TOutput>,
    options?: RegisterOptions,
  ): Result<CapabilityKey, KernelError>;
  has(key: CapabilityKey): boolean;
  list(): readonly CapabilityDescriptor[];
}

/** Contrato de resolución de capacidades registradas. */
export interface CapabilityResolver {
  resolve<TInput, TOutput>(
    id: CapabilityId,
    version?: CapabilityVersion,
  ): Result<Capability<TInput, TOutput>, KernelError>;
}