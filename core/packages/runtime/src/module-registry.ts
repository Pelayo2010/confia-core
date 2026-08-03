// Origen: Nokai Project — `src/core/framework/modules/ModuleRegistry.ts` L11-49.
// Clasificación: registry (estado mutable encapsulado).
//
// Divergencia D-R9: los duplicados y los módulos ausentes lanzaban
// `ModuleDuplicateError` / `ModuleNotFoundError`; por ADR-004 se devuelven
// como `Result`. El registro conserva además el estado por módulo para poder
// satisfacer `ModuleRecord` del contrato de `@pelayo2010/kernel`.

import type { Result } from "@pelayo2010/types";
import type {
  KernelError,
  Module,
  ModuleId,
  ModuleRecord,
  ModuleRegistry as ModuleRegistryContract,
  ModuleState,
} from "@pelayo2010/kernel";
import { coreError, err, ok } from "./result.js";

/** Registro de módulos: una única versión activa por `ModuleId`. */
export class InMemoryModuleRegistry implements ModuleRegistryContract {
  private readonly modules = new Map<ModuleId, Module>();
  private readonly states = new Map<ModuleId, ModuleState>();

  register(module: Module): Result<ModuleId, KernelError> {
    const id = module.descriptor.id;
    if (this.modules.has(id)) {
      return err(
        coreError("KERNEL_DUPLICATE_MODULE", `Module "${id}" already registered`, {
          moduleId: id,
        }),
      );
    }
    this.modules.set(id, module);
    this.states.set(id, "registered");
    return ok(id);
  }

  unregister(id: ModuleId): Result<ModuleId, KernelError> {
    if (!this.modules.delete(id)) {
      return err(
        coreError("KERNEL_MODULE_NOT_FOUND", `Module "${id}" not registered`, {
          moduleId: id,
        }),
      );
    }
    this.states.delete(id);
    return ok(id);
  }

  has(id: ModuleId): boolean {
    return this.modules.has(id);
  }

  get(id: ModuleId): Result<Module, KernelError> {
    const module = this.modules.get(id);
    return module === undefined
      ? err(
          coreError("KERNEL_MODULE_NOT_FOUND", `Module "${id}" not registered`, {
            moduleId: id,
          }),
        )
      : ok(module);
  }

  list(): readonly ModuleRecord[] {
    return Array.from(this.modules.values(), (module) => ({
      descriptor: module.descriptor,
      state: this.states.get(module.descriptor.id) ?? "registered",
    }));
  }

  /** Identificadores registrados, en orden de inserción. */
  ids(): readonly ModuleId[] {
    return Array.from(this.modules.keys());
  }

  /** Estado actual de un módulo. */
  stateOf(id: ModuleId): ModuleState | undefined {
    return this.states.get(id);
  }

  /** Actualiza el estado de un módulo ya registrado. */
  setState(id: ModuleId, state: ModuleState): void {
    if (this.modules.has(id)) this.states.set(id, state);
  }

  get size(): number {
    return this.modules.size;
  }
}