import { describe, expect, it } from "vitest";
import {
  DefaultCapabilityResolver,
  InMemoryCapabilityRegistry,
} from "@pelayo2010/runtime";

const version = (raw: string) => {
  const [major, minor, patch] = raw.split(".").map(Number);
  return { major, minor, patch, prerelease: [], raw };
};

const capability = (id: string, raw: string, invoke: (input: unknown) => unknown) => ({
  descriptor: { id: id as never, version: version(raw), title: id },
  provider: { invoke },
});

describe("InMemoryCapabilityRegistry", () => {
  it("registra, rechaza duplicados y permite overwrite", () => {
    const registry = new InMemoryCapabilityRegistry();
    const cap = capability("c-1", "1.0.0", (x) => x);
    const first = registry.register(cap as never);
    expect(first.ok).toBe(true);

    const dup = registry.register(cap as never);
    expect(dup.ok).toBe(false);
    if (!dup.ok) expect(dup.error.code).toBe("KERNEL_DUPLICATE_CAPABILITY");

    const overwritten = registry.register(cap as never, { overwrite: true });
    expect(overwritten.ok).toBe(true);
  });

  it("has, unregister y list reflejan el estado", () => {
    const registry = new InMemoryCapabilityRegistry();
    const cap = capability("c-2", "1.0.0", (x) => x);
    const key = registry.register(cap as never);
    expect(key.ok).toBe(true);
    if (!key.ok) return;
    expect(registry.has(key.value)).toBe(true);
    expect(registry.list()).toHaveLength(1);
    expect(registry.unregister(key.value)).toBe(true);
    expect(registry.unregister(key.value)).toBe(false);
    expect(registry.has(key.value)).toBe(false);
  });

  it("versions ordena en semver ascendente y filtra por id", () => {
    const registry = new InMemoryCapabilityRegistry();
    registry.register(capability("c-3", "2.0.0", (x) => x) as never);
    registry.register(capability("c-3", "1.0.0", (x) => x) as never);
    registry.register(capability("c-3", "1.5.0", (x) => x) as never);
    registry.register(capability("other", "9.0.0", (x) => x) as never);

    const versions = registry.versions("c-3" as never);
    expect(versions.map((v) => v.raw)).toEqual(["1.0.0", "1.5.0", "2.0.0"]);
  });

  it("get devuelve la capacidad exacta o undefined", () => {
    const registry = new InMemoryCapabilityRegistry();
    registry.register(capability("c-4", "1.0.0", (x) => x) as never);
    expect(registry.get("c-4" as never, version("1.0.0"))).toBeDefined();
    expect(registry.get("c-4" as never, version("9.9.9"))).toBeUndefined();
  });

  it("latest devuelve la última versión o undefined si no hay ninguna", () => {
    const registry = new InMemoryCapabilityRegistry();
    expect(registry.latest("missing" as never)).toBeUndefined();
    registry.register(capability("c-5", "1.0.0", (x) => x) as never);
    registry.register(capability("c-5", "2.0.0", (x) => x) as never);
    const latest = registry.latest("c-5" as never);
    expect(latest?.descriptor.version.raw).toBe("2.0.0");
  });
});

describe("DefaultCapabilityResolver", () => {
  it("resolve por última versión y por versión exacta", () => {
    const registry = new InMemoryCapabilityRegistry();
    registry.register(capability("r-1", "1.0.0", (x) => x) as never);
    registry.register(capability("r-1", "2.0.0", (x) => x) as never);
    const resolver = new DefaultCapabilityResolver(registry);

    const latest = resolver.resolve("r-1" as never);
    expect(latest.ok).toBe(true);
    if (latest.ok) expect(latest.value.descriptor.version.raw).toBe("2.0.0");

    const exact = resolver.resolve("r-1" as never, version("1.0.0"));
    expect(exact.ok).toBe(true);
    if (exact.ok) expect(exact.value.descriptor.version.raw).toBe("1.0.0");
  });

  it("resolve falla si la capacidad no existe", () => {
    const registry = new InMemoryCapabilityRegistry();
    const resolver = new DefaultCapabilityResolver(registry);
    const result = resolver.resolve("missing" as never);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("KERNEL_CAPABILITY_NOT_FOUND");

    const withVersion = resolver.resolve("missing" as never, version("1.0.0"));
    expect(withVersion.ok).toBe(false);
  });

  it("invoke ejecuta el provider y devuelve ok", async () => {
    const registry = new InMemoryCapabilityRegistry();
    registry.register(capability("inv-1", "1.0.0", (x) => `hello ${x}`) as never);
    const resolver = new DefaultCapabilityResolver(registry);
    const result = await resolver.invoke("inv-1" as never, "world");
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value).toBe("hello world");
  });

  it("invoke devuelve error si resolve falla", async () => {
    const registry = new InMemoryCapabilityRegistry();
    const resolver = new DefaultCapabilityResolver(registry);
    const result = await resolver.invoke("missing" as never, {});
    expect(result.ok).toBe(false);
  });

  it("invoke aísla el fallo del provider en un Result de error", async () => {
    const registry = new InMemoryCapabilityRegistry();
    registry.register(
      capability("inv-2", "1.0.0", () => {
        throw new Error("boom");
      }) as never,
    );
    const resolver = new DefaultCapabilityResolver(registry);
    const result = await resolver.invoke("inv-2" as never, {});
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("KERNEL_COMPONENT");
      expect(result.error.details).toMatchObject({ cause: "boom" });
    }
  });

  it("invoke maneja rechazos asíncronos del provider", async () => {
    const registry = new InMemoryCapabilityRegistry();
    registry.register(
      capability("inv-3", "1.0.0", async () => {
        throw "string-cause";
      }) as never,
    );
    const resolver = new DefaultCapabilityResolver(registry);
    const result = await resolver.invoke("inv-3" as never, {});
    expect(result.ok).toBe(false);
  });
});
