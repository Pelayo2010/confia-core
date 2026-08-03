// Origen: Nokai Project — `src/core/framework/capabilities/CapabilityRegistry.ts`
// L20-80 y `CapabilityResolver.ts` L15-66.
// Clasificación: registry (estado mutable encapsulado).
//
// Implementan los contratos `CapabilityRegistry` / `CapabilityResolver` de
// `@pelayo2010/kernel` (B04 §3.2 posee el contrato, §3.3 la implementación).
//
// Divergencias:
// - D-R6: los duplicados y los fallos de invocación devolvían excepciones
//   (`CapabilityDuplicateError`, `CapabilityNotFoundError`,
//   `CapabilityInvocationError`); por ADR-004 se devuelven como `Result`.
// - D-R7: `asCapabilityId` del origen validaba la cadena; la validación de
//   entrada es de `adapters` (ADR-002), por lo que las firmas exigen
//   `CapabilityId` ya construido.
// - D-R8: la firma flexible de `invoke(id, input | version, input)` se sustituye
//   por una firma explícita; el origen la resolvía inspeccionando el objeto en
//   caliente, lo que es validación estructural en runtime.

import type { Result } from "@pelayo2010/types";
import {
  compareSemVer,
  toCapabilityKey,
  type Capability,
  type CapabilityDescriptor,
  type CapabilityId,
  type CapabilityKey,
  type CapabilityRegistry as CapabilityRegistryContract,
  type CapabilityResolver as CapabilityResolverContract,
  type CapabilityVersion,
  type KernelError,
  type RegisterOptions,
} from "@pelayo2010/kernel";
import { coreError, err, messageOf, ok } from "./result.js";

type AnyCapability = Capability<never, unknown>;

/** Registro versionado en memoria. Estado mutable encapsulado en la instancia. */
export class InMemoryCapabilityRegistry implements CapabilityRegistryContract {
  private readonly entries = new Map<CapabilityKey, AnyCapability>();

  register<TInput, TOutput>(
    capability: Capability<TInput, TOutput>,
    options?: RegisterOptions,
  ): Result<CapabilityKey, KernelError> {
    const { id, version } = capability.descriptor;
    const key = toCapabilityKey(id, version);
    if (this.entries.has(key) && options?.overwrite !== true) {
      return err(
        coreError(
          "KERNEL_DUPLICATE_CAPABILITY",
          `capability "${id}" version "${version.raw}" is already registered`,
          { capabilityId: id, version: version.raw },
        ),
      );
    }
    this.entries.set(key, capability as unknown as AnyCapability);
    return ok(key);
  }

  unregister(key: CapabilityKey): boolean {
    return this.entries.delete(key);
  }

  has(key: CapabilityKey): boolean {
    return this.entries.has(key);
  }

  list(): readonly CapabilityDescriptor[] {
    return Array.from(this.entries.values(), (capability) => capability.descriptor);
  }

  /** Versiones registradas de una capacidad, en orden semver ascendente. */
  versions(id: CapabilityId): readonly CapabilityVersion[] {
    const out: CapabilityVersion[] = [];
    for (const capability of this.entries.values()) {
      if (capability.descriptor.id === id) out.push(capability.descriptor.version);
    }
    return out.sort(compareSemVer);
  }

  /** Capacidad exacta por id y versión. */
  get<TInput, TOutput>(
    id: CapabilityId,
    version: CapabilityVersion,
  ): Capability<TInput, TOutput> | undefined {
    const entry = this.entries.get(toCapabilityKey(id, version));
    return entry as Capability<TInput, TOutput> | undefined;
  }

  /** Última versión registrada de una capacidad. */
  latest<TInput, TOutput>(id: CapabilityId): Capability<TInput, TOutput> | undefined {
    const versions = this.versions(id);
    const last = versions[versions.length - 1];
    return last === undefined ? undefined : this.get<TInput, TOutput>(id, last);
  }
}

/** Resolución e invocación de capacidades registradas. Sin estado propio. */
export class DefaultCapabilityResolver implements CapabilityResolverContract {
  constructor(private readonly registry: InMemoryCapabilityRegistry) {}

  resolve<TInput, TOutput>(
    id: CapabilityId,
    version?: CapabilityVersion,
  ): Result<Capability<TInput, TOutput>, KernelError> {
    const capability =
      version === undefined
        ? this.registry.latest<TInput, TOutput>(id)
        : this.registry.get<TInput, TOutput>(id, version);
    if (capability === undefined) {
      return err(
        coreError(
          "KERNEL_CAPABILITY_NOT_FOUND",
          `capability "${id}"${version ? ` @${version.raw}` : ""} not found`,
          { capabilityId: id },
        ),
      );
    }
    return ok(capability);
  }

  /** Invoca una capacidad aislando cualquier fallo del proveedor (ADR-004). */
  async invoke<TInput, TOutput>(
    id: CapabilityId,
    input: TInput,
    version?: CapabilityVersion,
  ): Promise<Result<TOutput, KernelError>> {
    const resolved = this.resolve<TInput, TOutput>(id, version);
    if (!resolved.ok) return resolved;
    try {
      return ok(await resolved.value.provider.invoke(input));
    } catch (cause) {
      return err(
        coreError("KERNEL_COMPONENT", `capability "${id}" invocation failed`, {
          capabilityId: id,
          cause: messageOf(cause),
        }),
      );
    }
  }
}