import { describe, it, expect } from "vitest";
import {
  classifyPriority,
  decideChannels,
  buildNotificationPayload,
  createOptimizerState,
  evaluateDelivery,
  createSeenMessages,
  rememberMessage,
  shouldDeferMedium,
  preemptsPendingMedium
} from "@pelayo2010/notifications";

describe("notifications", () => {
  describe("routing", () => {
    it("classifyPriority", () => {
      expect(classifyPriority(1)).toBe("high");
    });

    it("decideChannels", () => {
      expect(decideChannels("high")).toContain("push");
    });

    it("buildNotificationPayload", () => {
      const source = { id: "1", userId: "u1", kind: "k", message: "m", priority: 1 };
      const p = buildNotificationPayload(source as any, "now");
      expect(p.tier).toBe("high");
    });
  });

  describe("optimizer", () => {
    it("evaluateDelivery", () => {
      const state = createOptimizerState();
      const input = {
        source: { id: "1", userId: "u1", kind: "k", message: "m", priority: 5 },
        now: Date.now()
      };
      const res = evaluateDelivery(state, input);
      expect(res.allow).toBe(true);
    });
  });

  describe("dispatch logic", () => {
    it("seen messages", () => {
      const seen = createSeenMessages(10);
      expect(rememberMessage(seen, "m1")).toBe(true);
      expect(rememberMessage(seen, "m1")).toBe(false);
    });

    it("defer logic", () => {
      expect(shouldDeferMedium("medium")).toBe(true);
      expect(preemptsPendingMedium("high")).toBe(true);
    });
  });
});
