import { describe, it, expect } from "vitest";
import { 
  canTransition, 
  compareSemVer, 
  isStable, 
  toCapabilityKey,
  LIFECYCLE_HOOKS,
  LIFECYCLE_TRANSITIONS
} from "@pelayo2010/kernel";

describe("Kernel", () => {
  describe("Lifecycle", () => {
    it("debe exponer hooks y transiciones", () => {
      expect(LIFECYCLE_HOOKS).toContain("onInit");
      expect(LIFECYCLE_TRANSITIONS.registered).toContain("initialized");
    });

    it("debe validar transiciones", () => {
      expect(canTransition("registered", "initialized")).toBe(true);
      expect(canTransition("disposed", "registered")).toBe(false);
    });
  });

  describe("Version", () => {
    const v1 = { major: 1, minor: 0, patch: 0, prerelease: [], raw: "1.0.0" };
    const v1rc = { major: 1, minor: 0, patch: 0, prerelease: ["rc", "1"], raw: "1.0.0-rc.1" };

    it("debe identificar versiones estables", () => {
      expect(isStable(v1)).toBe(true);
      expect(isStable(v1rc)).toBe(false);
    });

    it("debe comparar versiones", () => {
      expect(compareSemVer(v1, v1rc)).toBeGreaterThan(0);
      expect(compareSemVer(v1rc, v1)).toBeLessThan(0);
      
      const v2 = { major: 2, minor: 0, patch: 0, prerelease: [], raw: "2.0.0" };
      expect(compareSemVer(v1, v2)).toBeLessThan(0);
    });
  });

  describe("Capability", () => {
    it("debe generar la clave de capacidad", () => {
      const v = { major: 1, minor: 0, patch: 0, prerelease: [], raw: "1.0.0" };
      expect(toCapabilityKey("test" as any, v)).toBe("test@1.0.0");
    });
  });
});
