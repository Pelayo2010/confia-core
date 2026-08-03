import { describe, it, expect, vi } from "vitest";
import {
  createKernelLogger,
  NOOP_LOGGER,
  InMemoryHealthRegistry,
  NOOP_METRICS,
  NOOP_OBSERVABILITY,
  createNoopObservability,
  ExporterHealth,
  MetricsHealthChecker,
  evaluateRuntimeHealth
} from "@pelayo2010/observability";

describe("observability", () => {
  describe("logger", () => {
    it("createKernelLogger delega en el sink", () => {
      const sink = vi.fn();
      const logger = createKernelLogger({ sink });
      logger.info("hola", { foo: "bar" });
      expect(sink).toHaveBeenCalledWith("info", "hola", { foo: "bar" });
    });
  });

  describe("health", () => {
    it("InMemoryHealthRegistry registra y chequea", async () => {
      const registry = new InMemoryHealthRegistry();
      registry.register(async () => ({ name: "test", status: "up", checkedAt: Date.now() }));
      const reports = await registry.snapshot();
      expect(reports).toHaveLength(1);
      expect(reports[0].status).toBe("up");
    });
  });

  describe("exporter health", () => {
    it("ExporterHealth trackea errores", () => {
      const health = new ExporterHealth({ exporterId: "test", warnRate: 0.1, downRate: 0.5 });
      expect(health.snapshot().status).toBe("healthy");
      health.recordError(new Error("fail"));
      health.recordError(new Error("fail"));
      expect(health.snapshot().status).toBe("down");
    });
  });

  describe("metrics health", () => {
    it("MetricsHealthChecker evalúa según métricas", () => {
      const checker = new MetricsHealthChecker();
      const health = new ExporterHealth({ exporterId: "e1" });
      checker.register(health);
      const snap = checker.snapshot();
      expect(snap.status).toBe("healthy");
    });
  });

  describe("runtime health", () => {
    it("evaluateRuntimeHealth comprueba estado", () => {
      const input = {
        activeMode: "kernel" as any,
        preferredMode: "kernel" as any,
        killSwitchActive: false,
        killSwitchReason: "",
        providers: [],
        initFailures: 0,
        checkedAt: Date.now()
      };
      const res = evaluateRuntimeHealth(input);
      expect(res.status).toBe("healthy");
      
      const res2 = evaluateRuntimeHealth({ ...input, killSwitchActive: true });
      expect(res2.status).toBe("blocked");
    });
  });

  describe("noop", () => {
    it("createNoopObservability funciona", () => {
      const obs = createNoopObservability();
      expect(obs.logger).toBeDefined();
    });
  });
});
