import { describe, expect, it } from "vitest";
import { DefaultModuleManager, InMemoryModuleRegistry } from "@pelayo2010/runtime";

const module = (
  id: string,
  opts: {
    dependencies?: string[];
    bind?: (ctx: unknown) => void;
    onInit?: () => void | Promise<void>;
    onStart?: () => void | Promise<void>;
    onStop?: () => void | Promise<void>;
    onDispose?: () => void | Promise<void>;
  } = {},
) => ({
  descriptor: { id: id as never, version: { major: 1, minor: 0, patch: 0, prerelease: [], raw: "1.0.0" }, dependencies: (opts.dependencies ?? []) as never },
  bind: opts.bind,
  onInit: opts.onInit,
  onStart: opts.onStart,
  onStop: opts.onStop,
  onDispose: opts.onDispose,
});

describe("DefaultModuleManager", () => {
  it("register invalida el orden cacheado", () => {
    const manager = new DefaultModuleManager();
    manager.register(module("a") as never);
    const first = manager.resolveOrder();
    expect(first.ok).toBe(true);
    manager.register(module("b") as never);
    const second = manager.resolveOrder();
    expect(second.ok).toBe(true);
    if (second.ok) expect(second.value).toContain("b" as never);
  });

  it("resuelve orden topológico con desempate alfabético", () => {
    const manager = new DefaultModuleManager();
    manager.register(module("z") as never);
    manager.register(module("a") as never);
    manager.register(module("m", { dependencies: ["a"] }) as never);
    const order = manager.resolveOrder();
    expect(order.ok).toBe(true);
    if (order.ok) {
      expect(order.value.indexOf("a" as never)).toBeLessThan(order.value.indexOf("m" as never));
      expect(order.value).toEqual(["a", "m", "z"]);
    }
  });

  it("falla si un módulo depende de otro desconocido", () => {
    const manager = new DefaultModuleManager();
    manager.register(module("a", { dependencies: ["ghost"] }) as never);
    const order = manager.resolveOrder();
    expect(order.ok).toBe(false);
    if (!order.ok) expect(order.error.code).toBe("KERNEL_MODULE_DEPENDENCY");
  });

  it("detecta dependencias cíclicas", () => {
    const manager = new DefaultModuleManager();
    manager.register(module("a", { dependencies: ["b"] }) as never);
    manager.register(module("b", { dependencies: ["a"] }) as never);
    const order = manager.resolveOrder();
    expect(order.ok).toBe(false);
    if (!order.ok) {
      expect(order.error.code).toBe("KERNEL_MODULE_DEPENDENCY");
      expect(order.error.message).toContain("Cyclic dependency");
    }
  });

  it("ejecuta el ciclo de vida completo llamando a los hooks en orden", async () => {
    const calls: string[] = [];
    const manager = new DefaultModuleManager();
    manager.register(
      module("a", {
        bind: () => calls.push("bind:a"),
        onInit: () => calls.push("init:a"),
        onStart: () => calls.push("start:a"),
        onStop: () => calls.push("stop:a"),
        onDispose: () => calls.push("dispose:a"),
      }) as never,
    );
    manager.register(
      module("b", {
        dependencies: ["a"],
        onInit: () => calls.push("init:b"),
        onStart: () => calls.push("start:b"),
        onStop: () => calls.push("stop:b"),
      }) as never,
    );

    expect((await manager.init()).ok).toBe(true);
    expect(calls).toEqual(["bind:a", "init:a", "init:b"]);

    calls.length = 0;
    expect((await manager.start()).ok).toBe(true);
    // start() re-ejecuta init primero pero los módulos ya inicializados no vuelven a correr onInit
    expect(calls).toEqual(["start:a", "start:b"]);

    calls.length = 0;
    expect((await manager.stop()).ok).toBe(true);
    expect(calls).toEqual(["stop:b", "stop:a"]);

    calls.length = 0;
    expect((await manager.dispose()).ok).toBe(true);
    expect(calls).toEqual(["dispose:a"]);
  });

  it("bind() se ejecuta una sola vez aunque init() se llame varias veces", async () => {
    let bindCalls = 0;
    const manager = new DefaultModuleManager();
    manager.register(module("a", { bind: () => bindCalls++ }) as never);
    await manager.init();
    await manager.init();
    expect(bindCalls).toBe(1);
  });

  it("aísla el fallo de bind() marcando el módulo como fallido sin abortar el resto", async () => {
    const manager = new DefaultModuleManager();
    manager.register(
      module("failing", {
        bind: () => {
          throw new Error("bind boom");
        },
      }) as never,
    );
    manager.register(module("ok") as never);
    const result = await manager.init();
    expect(result.ok).toBe(true);
    expect(manager.hasFailed("failing" as never)).toBe(true);
    const failures = manager.listFailures();
    expect(failures).toHaveLength(1);
    expect(failures[0]?.hook).toBe("bind");
    expect(failures[0]?.error.message).toContain("bind boom");
  });

  it("aísla el fallo de un hook de ciclo de vida sin abortar el resto", async () => {
    const manager = new DefaultModuleManager();
    manager.register(
      module("failing", {
        onInit: () => {
          throw new Error("init boom");
        },
      }) as never,
    );
    manager.register(module("ok", { onInit: () => undefined }) as never);
    const result = await manager.init();
    expect(result.ok).toBe(true);
    expect(manager.hasFailed("failing" as never)).toBe(true);
    // el módulo ok no fallado continúa avanzando de estado
    expect(manager.registry.stateOf("ok" as never)).toBe("initialized");
    expect(manager.registry.stateOf("failing" as never)).toBe("registered");
  });

  it("resolveOrder falla propaga el error a init/start/stop/dispose", async () => {
    const manager = new DefaultModuleManager();
    manager.register(module("a", { dependencies: ["ghost"] }) as never);
    expect((await manager.init()).ok).toBe(false);
    expect((await manager.start()).ok).toBe(false);
    expect((await manager.stop()).ok).toBe(false);
    expect((await manager.dispose()).ok).toBe(false);
  });

  it("runHook ignora módulos desconocidos o ya dispuestos", async () => {
    const registry = new InMemoryModuleRegistry();
    const manager = new DefaultModuleManager({ registry });
    manager.register(module("a") as never);
    registry.setState("a" as never, "disposed");
    const result = await manager.start();
    expect(result.ok).toBe(true);
    expect(registry.stateOf("a" as never)).toBe("disposed");
  });

  it("acepta un registry y contexto inyectados en las opciones", () => {
    const registry = new InMemoryModuleRegistry();
    const manager = new DefaultModuleManager({ registry, context: {} });
    expect(manager.registry).toBe(registry);
  });
});
