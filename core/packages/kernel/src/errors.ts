// Origen: Nokai Project — `src/core/framework/kernel/KernelError.ts`
// (`KernelValidationError`, `KernelStateError`, `KernelDuplicateComponentError`,
// `KernelComponentError`), usadas en `Kernel.ts` L90-107, L165-168, L179-183.
// Clasificación: contrato (tipo estructural).
//
// Por B04 A-3 y ADR-004 las clases se sustituyen por códigos serializables.
// El prefijo heredado `NOKAI_CORE_*` se descarta (ADR-007).

import type { CoreErrorOf } from "@pelayo2010/types";

/** Códigos de error del dominio Kernel. */
export type KernelErrorCode =
  | "KERNEL_VALIDATION"
  | "KERNEL_STATE"
  | "KERNEL_DUPLICATE_COMPONENT"
  | "KERNEL_COMPONENT"
  | "KERNEL_CAPABILITY_NOT_FOUND"
  | "KERNEL_DUPLICATE_CAPABILITY"
  | "KERNEL_MODULE_NOT_FOUND"
  | "KERNEL_DUPLICATE_MODULE"
  | "KERNEL_MODULE_DEPENDENCY";

/** Error del dominio Kernel, normalizado a `CoreError` (ADR-004). */
export type KernelError = CoreErrorOf<KernelErrorCode>;