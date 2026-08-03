import { describe, expect, it } from "vitest";
import {
  CoreKernel,
  CoreKernelBuilder,
  KEY_PATTERN,
  RUNTIME_SELECTOR_KEY,
  coreError,
  err,
  isErr,
  isOk,
  messageOf,
} from "@pelayo2010/runtime";
import type { KernelComponent } from "@pelayo2010/kernel";

describe("@pelayo2010/runtime public API", () => {
  describe("result helpers", () => {
    it("coreError builds a CoreError with optional details", () => {
      const withDetails = coreError("SOME_CODE", "boom", { extra: 1 });
      expect(withDetails).toEqual({ code: "SOME_CODE", message: "boom", details: { extra: 1 } });

      const withoutDetails = coreError("SOME_CODE", "boom");
      expect(withoutDetails).toEqual({ code: "SOME_CODE", message: "boom" });
      expect(withoutDetails).not.toHaveProperty("details");
    });

    it("isOk / isErr narrow Result correctly", () => {
      const failure = err(coreError("X", "fail"));
      expect(isErr(failure)).toBe(true);
      expect(isOk(failure)).toBe(false);
    });

    it("messageOf normalizes strings, Errors and unknown values", () => {
      expect(messageOf("plain string")).toBe("plain string");
      expect(messageOf(new Error("boom"))).toBe("boom");
      expect(messageOf(42)).toBe("42");
      expect(messageOf(null)).toBe("null");
    });
  });

  describe("KEY_PATTERN", () => {
    it("accepts dotted lower-case identifiers", () => {
      expect(KEY_PATTERN.test("service.timeout_ms")).toBe(true);
      expect(KEY_PATTERN.test("a.b.c")).toBe(true);
    });

    it("rejects invalid keys", () => {
      expect(KEY_PATTERN.test("Service.Timeout")).toBe(false);
      expect(KEY_PATTERN.test(".leading")).toBe(false);
      expect(KEY_PATTERN.test("trailing.")).toBe(false);
      expect(KEY_PATTERN.test("")).toBe(false);
    });
  });

  describe("RUNTIME_SELECTOR_KEY", () => {
    it("is a stable non-empty string constant", () => {
      expect(typeof RUNTIME_SELECTOR_KEY).toBe("string");
      expect(RUNTIME_SELECTOR_KEY.length).toBeGreaterThan(0);
    });
  });

  describe("CoreKernel", () => {
    it("starts in 'registered' state and transitions through init/start/stop/dispose", async () => {
      const kernel = new CoreKernel();
      expect(kernel.state).toBe("registered");

      const started = await kernel.start();
      expect(isOk(started)).toBe(true);
      expect(kernel.state).toBe("started");

      const stopped = await kernel.stop();
      expect(isOk(stopped)).toBe(true);
      expect(kernel.state).toBe("stopped");

      const disposed = await kernel.dispose();
      expect(isOk(disposed)).toBe(true);
      expect(kernel.state).toBe("disposed");
    });

    it("rejects registering a component after the kernel has started", async () => {
      const kernel = new CoreKernel();
      await kernel.start();

      const component: KernelComponent = { descriptor: { id: "late" as never } };
      const result = kernel.registerComponent(component);
      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error.code).toBe("KERNEL_STATE");
      }
    });

    it("rejects duplicate component registration", () => {
      const kernel = new CoreKernel();
      const component: KernelComponent = { descriptor: { id: "dup" as never } };
      expect(isOk(kernel.registerComponent(component))).toBe(true);

      const second = kernel.registerComponent(component);
      expect(isErr(second)).toBe(true);
      if (isErr(second)) {
        expect(second.error.code).toBe("KERNEL_DUPLICATE_COMPONENT");
      }
    });
  });

  describe("CoreKernelBuilder", () => {
    it("builds a kernel with registered components", () => {
      const component: KernelComponent = { descriptor: { id: "comp-a" as never } };
      const builder = new CoreKernelBuilder();
      builder.withComponent(component);

      const result = builder.build();
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value).toBeInstanceOf(CoreKernel);
        expect(result.value.components()).toHaveLength(1);
      }
    });

    it("fails on a second call to build() (single use)", () => {
      const builder = new CoreKernelBuilder();
      expect(isOk(builder.build())).toBe(true);

      const second = builder.build();
      expect(isErr(second)).toBe(true);
      if (isErr(second)) {
        expect(second.error.code).toBe("KERNEL_STATE");
      }
    });
  });
});
