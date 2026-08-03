// Origen: Nokai Project — `src/core/framework/kernel/KernelBuilder.ts` L12-54.
// Clasificación: contrato de builder puro.
//
// B04 A-7 asigna el builder a `kernel` porque el origen declara literalmente
// «sin side effects: sólo construye + registra» (L4-5).
//
// Divergencia D-K8: el origen acumula en arrays mutables privados y ejecuta
// `new Kernel(...)` en `build()`. Estado mutable e instanciación pertenecen a
// `runtime` (C-3). Aquí se migra la **forma fluida** del builder como contrato
// y `build()` devuelve `Result` (ADR-004). `createKernel` (L52-54) NO se migra:
// es una fábrica que instancia, propiedad de `runtime`.

import type { Result } from "@pelayo2010/types";
import type { Capability, RegisterOptions } from "./capability.js";
import type { KernelError } from "./errors.js";
import type { Kernel, KernelComponent } from "./kernel.js";

/** Contrato del constructor fluido del Kernel. Sin efectos secundarios. */
export interface KernelBuilder {
  withComponent(component: KernelComponent): KernelBuilder;
  withCapability<TInput, TOutput>(
    capability: Capability<TInput, TOutput>,
    options?: RegisterOptions,
  ): KernelBuilder;
  build(): Result<Kernel, KernelError>;
}