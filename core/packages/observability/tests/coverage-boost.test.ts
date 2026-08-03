import { describe, it, expect, vi } from "vitest";
import {
  createKernelLogger,
  ExporterHealth,
  createExporterHealth,
  MetricsHealthChecker,
  InMemoryHealthRegistry,
  createNoopObservability,
  evaluateRuntimeHealth,
} from "@pelayo2010/observability";
import { ok, err, coreError, messageOf } from "../src/result.js";

describe("observability result helpers", () => {
  it("ok/err/coreError/messageOf", () => {
    expect(ok(1)).toEqual({ ok: true, value: 1 });
    expect(err("e")).toEqual({ ok: false, error: "e" });
    expect(coreError("C", "m", { a: "1" })).toEqual({ code: "C", message: "m", details: { a: "1" } });
    expect(coreError("C", "m")).toEqual({ code: "C", message: "m" });
    expect(messageOf("s")).toBe("s");
    expect(messageOf(new Error("e"))).toBe("e");
    expect(messageOf(1)).toBe("1");
  });
});

describe("logger — ramas de bindings", () => {
  it("aplica bindings base combinados con fields", () => {
    const sink = vi.fn();
    const logger = createKernelLogger({ sink, bindings: { svc: "x" } });
    logger.warn("hola", { extra: 1 });
    expect(sink).toHaveBeenCalledWith("warn", "hola", { svc: "x", extra: 1 });
  });

  it("usa sólo bindings cuando no hay fields", () => {
    const sink = vi.fn();
    const logger = createKernelLogger({ sink, bindings: { svc: "x" } });
    logger.debug("hola");
    expect(sink).toHaveBeenCalledWith("debug", "hola", { svc: "x" });
  });

  it("usa fields directamente cuando no hay bindings base", () => {
    const sink = vi.fn();
    const logger = createKernelLogger({ sink });
    logger.error("hola", { a: 1 });
    expect(sink).toHaveBeenCalledWith("error", "hola", { a: 1 });
  });

  it("child hereda y combina bindings", () => {
    const sink = vi.fn();
    const logger = createKernelLogger({ sink, bindings: { svc: "x" } });
    const child = logger.child({ req: "1" });
    child.info("hola");
    expect(sink).toHaveBeenCalledWith("info", "hola", { svc: "x", req: "1" });
  });

  it("logger noop no lanza sin sink", () => {
    const logger = createKernelLogger();
    expect(() => logger.info("x")).not.toThrow();
  });
});

describe("exporter-health — validación y ramas", () => {
  it("createExporterHealth falla con exporterId vacío", () => {
    const res = createExporterHealth({ exporterId: "" });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe("OBSERVABILITY_VALIDATION");
  });

  it("createExporterHealth falla si warnRate > downRate", () => {
    const res = createExporterHealth({ exporterId: "e1", warnRate: 0.9, downRate: 0.1 });
    expect(res.ok).toBe(false);
  });

  it("createExporterHealth construye correctamente", () => {
    const res = createExporterHealth({ exporterId: "e1" });
    expect(res.ok).toBe(true);
  });

  it("degraded cuando el error rate supera warnRate", () => {
    const health = new ExporterHealth({ exporterId: "e1", warnRate: 0.1, downRate: 0.9 });
    health.recordSuccess(10);
    health.recordError("boom");
    expect(health.snapshot().status).toBe("degraded");
  });

  it("recorta la ventana rodante al superar windowSize", () => {
    const health = new ExporterHealth({ exporterId: "e1", windowSize: 2 });
    health.recordSuccess(1);
    health.recordSuccess(2);
    health.recordSuccess(3);
    expect(health.snapshot().sampleSize).toBe(2);
  });

  it("normaliza latencias negativas o no finitas a 0", () => {
    const health = new ExporterHealth({ exporterId: "e1" });
    health.recordSuccess(-5);
    health.recordSuccess(NaN);
    expect(health.snapshot().avgLatencyMs).toBe(0);
  });

  it("reset limpia todo el estado", () => {
    const health = new ExporterHealth({ exporterId: "e1" });
    health.recordSuccess(5);
    health.recordError("boom");
    health.reset();
    const snap = health.snapshot();
    expect(snap.sampleSize).toBe(0);
    expect(snap.successCount).toBe(0);
    expect(snap.errorCount).toBe(0);
    expect(snap.lastError).toBeNull();
  });

  it("availability es 1 sin observaciones", () => {
    const health = new ExporterHealth({ exporterId: "e1" });
    expect(health.snapshot().availability).toBe(1);
  });

  it("recordError usa causa desconocida por defecto", () => {
    const health = new ExporterHealth({ exporterId: "e1" });
    health.recordError(undefined);
    expect(health.snapshot().lastError).toBe("unknown");
  });
});

describe("metrics-health — MetricsHealthChecker", () => {
  it("register falla con id duplicado", () => {
    const checker = new MetricsHealthChecker();
    const h1 = new ExporterHealth({ exporterId: "e1" });
    const h2 = new ExporterHealth({ exporterId: "e1" });
    expect(checker.register(h1).ok).toBe(true);
    const res = checker.register(h2);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe("OBSERVABILITY_DUPLICATE_TRACKER");
  });

  it("unregister/get/size/clear funcionan", () => {
    const checker = new MetricsHealthChecker();
    const h1 = new ExporterHealth({ exporterId: "e1" });
    checker.register(h1);
    expect(checker.get("e1")).toBe(h1);
    expect(checker.size()).toBe(1);
    expect(checker.unregister("e1")).toBe(true);
    expect(checker.unregister("missing")).toBe(false);
    checker.register(h1);
    checker.clear();
    expect(checker.size()).toBe(0);
  });

  it("snapshot agrega status down cuando algún exportador está down", () => {
    const checker = new MetricsHealthChecker({ clock: () => 42 });
    const down = new ExporterHealth({ exporterId: "down1", warnRate: 0.1, downRate: 0.2 });
    down.recordError("x");
    checker.register(down);
    const snap = checker.snapshot();
    expect(snap.status).toBe("down");
    expect(snap.checkedAt).toBe(42);
    expect(snap.counts.down).toBe(1);
  });

  it("snapshot agrega status degraded cuando ninguno está down", () => {
    const checker = new MetricsHealthChecker();
    const degraded = new ExporterHealth({ exporterId: "d1", warnRate: 0.1, downRate: 0.9 });
    degraded.recordSuccess(1);
    degraded.recordError("x");
    checker.register(degraded);
    expect(checker.snapshot().status).toBe("degraded");
  });
});

describe("noop — InMemoryHealthRegistry", () => {
  it("ignora valores no-función en register", () => {
    const registry = new InMemoryHealthRegistry();
    registry.register("no-fn" as any);
    expect(registry.size()).toBe(0);
  });

  it("clear vacía los chequeos registrados", async () => {
    const registry = new InMemoryHealthRegistry();
    registry.register(() => ({ name: "a", status: "up" as any, checkedAt: 1 }));
    registry.clear();
    expect(registry.size()).toBe(0);
    expect(await registry.snapshot()).toEqual([]);
  });

  it("aísla un chequeo que lanza y produce reporte down", async () => {
    const registry = new InMemoryHealthRegistry({ clock: () => 7 });
    registry.register(() => {
      throw new Error("boom");
    });
    const reports = await registry.snapshot();
    expect(reports[0]).toMatchObject({ name: "unknown", status: "down", message: "boom", checkedAt: 7 });
  });

  it("createNoopObservability expone health funcional", async () => {
    const obs = createNoopObservability();
    obs.health.register(() => ({ name: "a", status: "up" as any, checkedAt: 1 }));
    const reports = await obs.health.snapshot();
    expect(reports).toHaveLength(1);
    expect(obs.metrics).toBeDefined();
    expect(obs.tracer.startSpan("x")).toBeDefined();
  });
});

describe("runtime-health — evaluateRuntimeHealth ramas", () => {
  const base = {
    activeMode: "kernel" as any,
    preferredMode: "kernel" as any,
    killSwitchActive: false,
    killSwitchReason: "",
    providers: [] as any[],
    initFailures: 0,
    checkedAt: 1,
  };

  it("blocked cuando hay un proveedor failed", () => {
    const res = evaluateRuntimeHealth({ ...base, providers: [{ id: "p1", kind: "kernel", state: "failed", lastError: "e" }] });
    expect(res.status).toBe("blocked");
  });

  it("degraded por initFailures > 0", () => {
    const res = evaluateRuntimeHealth({ ...base, initFailures: 1 });
    expect(res.status).toBe("degraded");
  });

  it("degraded cuando el modo activo difiere del preferido", () => {
    const res = evaluateRuntimeHealth({ ...base, activeMode: "legacy" as any, preferredMode: "kernel" as any });
    expect(res.status).toBe("degraded");
  });

  it("healthy cuando activeMode es null", () => {
    const res = evaluateRuntimeHealth({ ...base, activeMode: null });
    expect(res.status).toBe("healthy");
  });
});
