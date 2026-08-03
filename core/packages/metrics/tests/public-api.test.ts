import { describe, expect, it } from "vitest";
import { everyNSampler, probabilisticSampler } from "@pelayo2010/metrics";
import type { MetricEvent } from "@pelayo2010/metrics";

function event(overrides: Partial<MetricEvent> = {}): MetricEvent {
  return {
    kind: "counter",
    name: "requests",
    value: 1,
    timestamp: 0,
    ...overrides,
  };
}

describe("@pelayo2010/metrics public API", () => {
  describe("everyNSampler", () => {
    it("rejects non-positive or non-finite n", () => {
      expect(everyNSampler(0).ok).toBe(false);
      expect(everyNSampler(-1).ok).toBe(false);
      expect(everyNSampler(Number.NaN).ok).toBe(false);
      expect(everyNSampler(Number.POSITIVE_INFINITY).ok).toBe(false);
    });

    it("samples exactly one out of every n events", () => {
      const result = everyNSampler(3);
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const decisions = Array.from({ length: 9 }, () => result.value.shouldSample(event()));
      expect(decisions).toEqual([
        false, false, true,
        false, false, true,
        false, false, true,
      ]);
    });

    it("floors fractional n and clamps to at least 1", () => {
      const result = everyNSampler(1.9);
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      // floor(1.9) = 1 -> samples every event
      expect(result.value.shouldSample(event())).toBe(true);
      expect(result.value.shouldSample(event())).toBe(true);
    });
  });

  describe("probabilisticSampler", () => {
    it("rejects a non-finite probability", () => {
      expect(probabilisticSampler(Number.NaN).ok).toBe(false);
    });

    it("always rejects when p <= 0", () => {
      const result = probabilisticSampler(0, () => 0.5);
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.value.shouldSample(event())).toBe(false);
    });

    it("always accepts when p >= 1", () => {
      const result = probabilisticSampler(1, () => 0.999999);
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.value.shouldSample(event())).toBe(true);
    });

    it("clamps out-of-range probabilities and uses the injected rng", () => {
      const result = probabilisticSampler(1.5, () => 0.999999);
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      // clamped to 1 -> always true regardless of rng value
      expect(result.value.shouldSample(event())).toBe(true);
    });

    it("delegates the decision to the injected rng for mid-range p", () => {
      let next = 0.1;
      const rng = () => next;
      const result = probabilisticSampler(0.5, rng);
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.value.shouldSample(event())).toBe(true); // 0.1 < 0.5
      next = 0.9;
      expect(result.value.shouldSample(event())).toBe(false); // 0.9 >= 0.5
    });
  });
});
