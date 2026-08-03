import { describe, expect, it } from "vitest";
import {
  ConfigBuilder,
  ConfigSchemaBuilder,
  ConfigStore,
  RETIREMENT_PHASES,
  RUNTIME_MODES,
  RUNTIME_NAME,
  RUNTIME_TRANSITIONS,
  RUNTIME_VERSION,
  RuntimeCoordinator,
  RuntimeSelector,
  DefaultCapabilityResolver,
  DefaultModuleManager,
  InMemoryCapabilityRegistry,
  InMemoryModuleRegistry,
  canRuntimeTransition,
  checkRuntimeTransition,
  checkTransition,
  createBrand,
  createConfig,
  createKernel,
  defaultModeForPhase,
  defineConfigSchema,
  isConfigKey,
  isFiniteNumber,
  isNonEmptyString,
  isPlainObject,
  isRetirementPhase,
  isRuntimeMode,
  isValidSemVer,
  kernelBuilder,
  ok,
  parseSemVer,
  requireFiniteNumber,
  requireNonEmptyString,
  retirementContractOf,
  runtimeContractOf,
  staticSource,
  whitelistSource,
} from "@pelayo2010/runtime";

const passthroughValidator = (_definition: unknown, value: unknown) => ok(value as never);

describe("Runtime", () => {
  describe("Guards y constantes", () => {
    it("predicados puros", () => {
      expect(isNonEmptyString("a")).toBe(true);
      expect(isNonEmptyString("")).toBe(false);
      expect(isFiniteNumber(1)).toBe(true);
      expect(isFiniteNumber(Number.NaN)).toBe(false);
      expect(isPlainObject({ a: 1 })).toBe(true);
      expect(isPlainObject([])).toBe(false);
    });

    it("require* devuelve Result y nunca lanza (ADR-004)", () => {
      const okStr = requireNonEmptyString("a", "nombre");
      expect(okStr).toEqual({ ok: true, value: "a" });

      const badStr = requireNonEmptyString("", "nombre");
      expect(badStr.ok).toBe(false);
      if (!badStr.ok) expect(badStr.error.code).toBe("RUNTIME_INVALID_ARGUMENT");

      expect(requireFiniteNumber(2).ok).toBe(true);
      expect(requireFiniteNumber("2").ok).toBe(false);
    });

    it("createBrand valida el valor marcado", () => {
      const asUserId = createBrand("UserId");
      expect(asUserId("u-1").ok).toBe(true);
      expect(asUserId("").ok).toBe(false);
    });

    it("expone identidad del runtime", () => {
      expect(RUNTIME_NAME).toBe("confia-core-runtime");
      expect(isValidSemVer(RUNTIME_VERSION)).toBe(true);
    });
  });

  describe("SemVer", () => {
    it("parseSemVer acepta versiones válidas", () => {
      const parsed = parseSemVer("1.2.3");
      expect(parsed.ok).toBe(true);
      if (parsed.ok) {
        expect(parsed.value.major).toBe(1);
        expect(parsed.value.minor).toBe(2);
        expect(parsed.value.patch).toBe(3);
        expect(parsed.value.raw).toBe("1.2.3");
      }
    });

    it("parseSemVer rechaza versiones inválidas sin lanzar", () => {
      expect(isValidSemVer("1.2")).toBe(false);
      expect(parseSemVer("1.2").ok).toBe(false);
    });
  });

  describe("Ciclo de vida", () => {
    it("transiciones del runtime", () => {
      expect(RUNTIME_TRANSITIONS.stopped).toContain("starting");
      expect(canRuntimeTransition("stopped", "starting")).toBe(true);
      expect(canRuntimeTransition("stopped", "started")).toBe(false);
      expect(checkRuntimeTransition("starting", "started").ok).toBe(true);

      const bad = checkRuntimeTransition("stopped", "started");
      expect(bad.ok).toBe(false);
    });

    it("transiciones del ciclo de vida del Kernel", () => {
      expect(checkTransition("registered", "initialized").ok).toBe(true);
      const bad = checkTransition("disposed", "started");
      expect(bad.ok).toBe(false);
      if (!bad.ok) expect(bad.error.code).toBe("RUNTIME_INVALID_TRANSITION");
    });
  });

  describe("Modos y retirada de legacy", () => {
    it("valida el conjunto cerrado de modos", () => {
      expect(RUNTIME_MODES).toEqual(["Legacy", "Shadow", "Compare", "Kernel"]);
      expect(isRuntimeMode("Kernel")).toBe(true);
      expect(isRuntimeMode("production")).toBe(false);
    });

    it("contrato observable de cada modo", () => {
      expect(runtimeContractOf("Legacy")).toEqual({
        mode: "Legacy",
        runsLegacy: true,
        runsKernel: false,
      });
      expect(runtimeContractOf("Shadow").runsKernel).toBe(true);
      expect(runtimeContractOf("Kernel").runsLegacy).toBe(false);
    });

    it("fases de retirada", () => {
      expect(RETIREMENT_PHASES).toContain("retired");
      expect(isRetirementPhase("attached")).toBe(true);
      expect(isRetirementPhase("unknown")).toBe(false);
      expect(isRuntimeMode(defaultModeForPhase("retired"))).toBe(true);
      expect(retirementContractOf("retired").phase).toBe("retired");
    });
  });

  describe("RuntimeSelector", () => {
    it("usa el modo por defecto cuando no hay preferencia", () => {
      const selector = new RuntimeSelector({ defaultMode: "Shadow" });
      expect(selector.decide().mode).toBe("Shadow");
    });

    it("respeta la preferencia leída", () => {
      const selector = new RuntimeSelector({ readMode: () => "Kernel" });
      expect(selector.decide().mode).toBe("Kernel");
    });

    it("el kill switch degrada la decisión", () => {
      const selector = new RuntimeSelector({ readMode: () => "Kernel" });
      expect(selector.isKillSwitchActive()).toBe(false);
      selector.engageKillSwitch("incidente");
      expect(selector.isKillSwitchActive()).toBe(true);
      expect(selector.killSwitchDetails().reason).toBe("incidente");
      expect(selector.decide().source).toBe("kill_switch");
      selector.releaseKillSwitch();
      expect(selector.decide().source).not.toBe("kill_switch");
    });

    it("setMode persiste la preferencia mediante writeMode", () => {
      let written: string | null = null;
      const selector = new RuntimeSelector({ writeMode: (m) => (written = m) });
      selector.setMode("Compare");
      expect(written).toBe("Compare");
    });
  });

  describe("Kernel ejecutable", () => {
    it("ciclo de vida completo", async () => {
      const kernel = createKernel();
      expect(kernel.state).toBe("registered");

      const init = await kernel.init();
      expect(init.ok).toBe(true);
      expect(kernel.state).toBe("initialized");

      expect((await kernel.start()).ok).toBe(true);
      expect(kernel.state).toBe("started");

      expect((await kernel.stop()).ok).toBe(true);
      expect((await kernel.dispose()).ok).toBe(true);
      expect(kernel.state).toBe("disposed");
    });

    it("registra componentes y rechaza duplicados", () => {
      const kernel = createKernel();
      const component = {
        descriptor: { id: "c-1", version: "1.0.0" },
      } as never;
      expect(kernel.registerComponent(component).ok).toBe(true);
      expect(kernel.registerComponent(component).ok).toBe(false);
      expect(kernel.components()).toHaveLength(1);
    });

    it("kernelBuilder es de uso único", () => {
      const builder = kernelBuilder();
      const first = builder.build();
      expect(first.ok).toBe(true);
      expect(builder.build().ok).toBe(false);
    });
  });

  describe("Registries", () => {
    it("CapabilityRegistry registra, consulta y elimina", () => {
      const registry = new InMemoryCapabilityRegistry();
      const resolver = new DefaultCapabilityResolver(registry);
      expect(registry.list()).toHaveLength(0);
      expect(registry.has("missing" as never)).toBe(false);
      expect(resolver).toBeInstanceOf(DefaultCapabilityResolver);
    });

    it("ModuleRegistry gestiona módulos y estados", () => {
      const registry = new InMemoryModuleRegistry();
      const module = {
        descriptor: { id: "m-1", version: "1.0.0", dependsOn: [] },
      } as never;
      expect(registry.register(module).ok).toBe(true);
      expect(registry.register(module).ok).toBe(false);
      expect(registry.has("m-1" as never)).toBe(true);
      expect(registry.get("m-1" as never).ok).toBe(true);
      expect(registry.ids()).toEqual(["m-1"]);
      expect(registry.unregister("m-1" as never).ok).toBe(true);
      expect(registry.unregister("m-1" as never).ok).toBe(false);
    });

    it("ModuleManager resuelve orden y reporta fallos", () => {
      const manager = new DefaultModuleManager();
      expect(manager.register({
          descriptor: { id: "a", version: "1.0.0", dependsOn: [] },
        } as never).ok).toBe(true);
      const order = manager.resolveOrder();
      expect(order.ok).toBe(true);
      if (order.ok) expect(order.value).toEqual(["a"]);
      expect(manager.listFailures()).toHaveLength(0);
      expect(manager.hasFailed("a" as never)).toBe(false);
    });
  });

  describe("Configuración", () => {
    it("isConfigKey aplica el patrón canónico", () => {
      expect(isConfigKey("runtime.global")).toBe(true);
      expect(isConfigKey("Runtime.Global")).toBe(false);
    });

    it("ConfigSchemaBuilder acumula errores en lugar de lanzar", () => {
      const bad = new ConfigSchemaBuilder()
        .defineKey({ key: "MAL", type: "string" } as never)
        .build();
      expect(bad.ok).toBe(false);
      if (!bad.ok) expect(bad.error.code).toBe("CONFIG_VALIDATION");

      const dup = new ConfigSchemaBuilder()
        .defineKey({ key: "a.b", type: "string" } as never)
        .defineKey({ key: "a.b", type: "string" } as never)
        .build();
      expect(dup.ok).toBe(false);
    });

    it("defineConfigSchema y ConfigStore resuelven fuentes y defaults", () => {
      const schema = defineConfigSchema([
        { key: "app.name", type: "string", default: "confia" },
        { key: "app.port", type: "number", required: true },
      ] as never);
      expect(schema.ok).toBe(true);
      if (!schema.ok) return;

      const store = ConfigStore.build(
        schema.value,
        [staticSource("env" as never, { "app.port": 8080 })],
        passthroughValidator as never,
      );
      expect(store.ok).toBe(true);
      if (!store.ok) return;

      const snapshot = store.value.snapshot();
      expect(snapshot.values).toEqual({ "app.name": "confia", "app.port": 8080 });
      expect(snapshot.sources).toEqual(["env"]);
      expect(store.value.has("app.name" as never)).toBe(true);
      expect(store.value.getOptional("app.missing" as never)).toBeUndefined();
    });

    it("ConfigStore falla si falta una clave requerida", () => {
      const schema = defineConfigSchema([
        { key: "app.port", type: "number", required: true },
      ] as never);
      expect(schema.ok).toBe(true);
      if (!schema.ok) return;

      const store = ConfigStore.build(schema.value, [], passthroughValidator as never);
      expect(store.ok).toBe(false);
    });

    it("whitelistSource proyecta y renombra claves", () => {
      const source = whitelistSource("env" as never, { PORT: 3000, SECRET: "x" }, [
        { from: "PORT", to: "app.port" },
      ]);
      expect(source.load()).toEqual({ "app.port": 3000 });
    });

    it("ConfigBuilder compone esquema y fuentes, y es de uso único", () => {
      const builder = createConfig(passthroughValidator as never);
      expect(builder).toBeInstanceOf(ConfigBuilder);
      const built = builder
        .defineKey({ key: "app.name", type: "string", default: "confia" } as never)
        .addSource(staticSource("defaults" as never, {}))
        .build();
      expect(built.ok).toBe(true);
      expect(builder.build().ok).toBe(false);
    });
  });

  describe("RuntimeCoordinator", () => {
    const provider = (kind: "legacy" | "kernel") => ({
      kind,
      start: () => ({ ok: true as const, value: () => undefined }),
    });

    it("valida el kind de los proveedores (ADR-004)", () => {
      const bad = RuntimeCoordinator.create({
        kernel: provider("legacy") as never,
      } as never);
      expect(bad.ok).toBe(false);

      const good = RuntimeCoordinator.create({
        kernel: provider("kernel") as never,
        legacy: provider("legacy") as never,
      } as never);
      expect(good.ok).toBe(true);
      if (!good.ok) return;
      expect(good.value.isRunning()).toBe(false);
      expect(good.value.isDisposed()).toBe(false);
      expect(good.value.currentMode()).toBeNull();
      expect(good.value.failureCount()).toBe(0);
      expect(good.value.providerStates().length).toBeGreaterThan(0);
    });
  });
});
