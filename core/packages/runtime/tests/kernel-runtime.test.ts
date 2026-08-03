import { describe, expect, it } from "vitest";
import { createKernel, kernelBuilder, InMemoryCapabilityRegistry } from "@pelayo2010/runtime";

const component = (
  id: string,
  hooks: {
    bind?: (ctx: unknown) => void;
    onInit?: () => void | Promise<void>;
    onStart?: () => void | Promise<void>;
    onStop?: () => void | Promise<void>;
    onDispose?: () => void | Promise<void>;
  } = {},
) => ({
  descriptor: { id: id as never, version: "1.0.0" as never },
  ...hooks,
});

const capability = (id: string, invoke: (i: unknown) => unknown = (x) => x) => ({
  descriptor: {
    id: id as never,
    version: { major: 1, minor: 0, patch: 0, prerelease: [], raw: "1.0.0" },
    title: id,
  },
  provider: { invoke },
});

describe("CoreKernel", () => {
  it("usa un id y versión por defecto", () => {
    const kernel = createKernel();
    expect(kernel.id).toBe("confia-core-kernel");
    expect(kernel.version.raw).toBeDefined();
  });

  it("acepta opciones explícitas de id, versión y capabilities compartidas", () => {
    const registry = new InMemoryCapabilityRegistry();
    const kernel = createKernel({
      id: "custom" as never,
      version: { major: 9, minor: 0, patch: 0, prerelease: [], raw: "9.0.0" },
      capabilities: registry,
    });
    expect(kernel.id).toBe("custom");
    expect(kernel.version.raw).toBe("9.0.0");
    expect(kernel.capabilities).toBe(registry);
  });

  it("rechaza registrar componentes tras started o disposed", async () => {
    const kernel = createKernel();
    await kernel.start();
    const rejectedStarted = kernel.registerComponent(component("late") as never);
    expect(rejectedStarted.ok).toBe(false);
    if (!rejectedStarted.ok) expect(rejectedStarted.error.code).toBe("KERNEL_STATE");

    await kernel.dispose();
    const rejectedDisposed = kernel.registerComponent(component("later") as never);
    expect(rejectedDisposed.ok).toBe(false);
  });

  it("aísla el fallo de bind() de un componente", async () => {
    const kernel = createKernel();
    kernel.registerComponent(
      component("bad", {
        bind: () => {
          throw new Error("bind boom");
        },
      }) as never,
    );
    const result = await kernel.init();
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("KERNEL_COMPONENT");
      expect(result.error.message).toContain("bind() failed");
    }
  });

  it("aísla el fallo de un hook de ciclo de vida", async () => {
    const kernel = createKernel();
    kernel.registerComponent(
      component("bad", {
        onStart: () => {
          throw new Error("start boom");
        },
      }) as never,
    );
    const result = await kernel.start();
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.message).toContain("onStart() failed");
  });

  it("start() invoca init() automáticamente si está en registered", async () => {
    const kernel = createKernel();
    const calls: string[] = [];
    kernel.registerComponent(
      component("c", {
        onInit: () => calls.push("init"),
        onStart: () => calls.push("start"),
      }) as never,
    );
    const result = await kernel.start();
    expect(result.ok).toBe(true);
    expect(calls).toEqual(["init", "start"]);
    expect(kernel.state).toBe("started");
  });

  it("dispose() detiene automáticamente si está started, y limpia componentes", async () => {
    const calls: string[] = [];
    const kernel = createKernel();
    kernel.registerComponent(
      component("c", {
        onStop: () => calls.push("stop"),
        onDispose: () => calls.push("dispose"),
      }) as never,
    );
    await kernel.start();
    const result = await kernel.dispose();
    expect(result.ok).toBe(true);
    expect(calls).toEqual(["stop", "dispose"]);
    expect(kernel.components()).toHaveLength(0);
  });

  it("propaga el fallo de stop() dentro de dispose()", async () => {
    const kernel = createKernel();
    kernel.registerComponent(
      component("c", {
        onStop: () => {
          throw new Error("stop boom");
        },
      }) as never,
    );
    await kernel.start();
    const result = await kernel.dispose();
    expect(result.ok).toBe(false);
  });

  it("rechaza transiciones ilegales de estado", async () => {
    const kernel = createKernel();
    const result = await kernel.stop();
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("KERNEL_STATE");
  });

  it("context() expone kernelId, version, capabilities y resolver", () => {
    const kernel = createKernel();
    const ctx = kernel.context();
    expect(ctx.kernelId).toBe(kernel.id);
    expect(ctx.capabilities).toBe(kernel.capabilities);
    expect(ctx.resolver).toBe(kernel.resolver);
  });

  it("components() refleja el estado actual para cada componente registrado", async () => {
    const kernel = createKernel();
    kernel.registerComponent(component("c1") as never);
    kernel.registerComponent(component("c2") as never);
    await kernel.start();
    const list = kernel.components();
    expect(list).toHaveLength(2);
    expect(list.every((c) => c.state === "started")).toBe(true);
  });
});

describe("CoreKernelBuilder", () => {
  it("compone componentes y capacidades antes de construir", () => {
    const builder = kernelBuilder();
    builder.withCapability(capability("cap-1") as never);
    builder.withComponent(component("comp-1") as never);
    const built = builder.build();
    expect(built.ok).toBe(true);
    if (built.ok) {
      expect(built.value.capabilities.has(("cap-1@1.0.0") as never)).toBe(true);
      expect(built.value.components()).toHaveLength(1);
    }
  });

  it("propaga el fallo de registro de capacidad duplicada", () => {
    const builder = kernelBuilder();
    builder.withCapability(capability("dup") as never);
    builder.withCapability(capability("dup") as never);
    const built = builder.build();
    expect(built.ok).toBe(false);
  });

  it("propaga el fallo de registro de componente duplicado", () => {
    const builder = kernelBuilder();
    builder.withComponent(component("dup") as never);
    builder.withComponent(component("dup") as never);
    const built = builder.build();
    expect(built.ok).toBe(false);
  });

  it("es de uso único: build() posterior falla con KERNEL_STATE", () => {
    const builder = kernelBuilder();
    expect(builder.build().ok).toBe(true);
    const second = builder.build();
    expect(second.ok).toBe(false);
    if (!second.ok) expect(second.error.code).toBe("KERNEL_STATE");
  });
});
