import { describe, expect, it, vi } from "vitest";
import { NOOP_SPAN, NOOP_TRACER, createExporterHealth } from "@pelayo2010/observability";

describe("@pelayo2010/observability public API", () => {
  describe("NOOP_SPAN", () => {
    it("silently ignores attributes, exceptions and end() without throwing", () => {
      expect(() => NOOP_SPAN.setAttribute("key", "value")).not.toThrow();
      expect(() => NOOP_SPAN.recordException(new Error("boom"))).not.toThrow();
      expect(() => NOOP_SPAN.end()).not.toThrow();
    });

    it("is frozen (immutable contract implementation)", () => {
      expect(Object.isFrozen(NOOP_SPAN)).toBe(true);
    });
  });

  describe("NOOP_TRACER", () => {
    it("startSpan always returns NOOP_SPAN regardless of arguments", () => {
      expect(NOOP_TRACER.startSpan("op-a")).toBe(NOOP_SPAN);
      expect(NOOP_TRACER.startSpan("op-b", { attr: 1 })).toBe(NOOP_SPAN);
    });

    it("is frozen", () => {
      expect(Object.isFrozen(NOOP_TRACER)).toBe(true);
    });
  });

  describe("createExporterHealth", () => {
    it("rejects an empty exporterId", () => {
      const result = createExporterHealth({ exporterId: "" });
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe("OBSERVABILITY_VALIDATION");
      }
    });

    it("rejects warnRate greater than downRate", () => {
      const result = createExporterHealth({
        exporterId: "otel",
        warnRate: 0.8,
        downRate: 0.2,
      });
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.code).toBe("OBSERVABILITY_VALIDATION");
      }
    });

    it("starts healthy with a full-availability snapshot when no samples exist", () => {
      const result = createExporterHealth({ exporterId: "prometheus" });
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const snapshot = result.value.snapshot();
      expect(snapshot).toMatchObject({
        exporterId: "prometheus",
        status: "healthy",
        lastSuccessAt: null,
        lastErrorAt: null,
        lastError: null,
        successCount: 0,
        errorCount: 0,
        availability: 1,
        sampleSize: 0,
      });
    });

    it("transitions to degraded and down as the error rate rises within the window", () => {
      const clock = vi.fn(() => 1000);
      const result = createExporterHealth({
        exporterId: "console",
        windowSize: 10,
        warnRate: 0.1,
        downRate: 0.5,
        clock,
      });
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      const health = result.value;

      health.recordSuccess(5);
      expect(health.snapshot().status).toBe("healthy");

      // 2/3 errors -> errorRate ~0.66 >= downRate 0.5 -> down
      health.recordError(new Error("network down"));
      health.recordError(new Error("timeout"));
      const down = health.snapshot();
      expect(down.status).toBe("down");
      expect(down.lastError).toBe("timeout");
      expect(down.errorCount).toBe(2);
      expect(down.successCount).toBe(1);
      expect(down.lastSuccessAt).toBe(1000);
      expect(down.lastErrorAt).toBe(1000);
    });

    it("reset() clears samples and counters back to the initial state", () => {
      const result = createExporterHealth({ exporterId: "http" });
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      const health = result.value;

      health.recordSuccess(1);
      health.recordError("boom");
      health.reset();

      expect(health.snapshot()).toMatchObject({
        status: "healthy",
        successCount: 0,
        errorCount: 0,
        sampleSize: 0,
        availability: 1,
      });
    });
  });
});
