import { describe, expect, it } from "vitest";
import { compareSemVer, isStable, type SemVer } from "../src/version.js";

function v(major: number, minor: number, patch: number, prerelease: string[] = []): SemVer {
  return {
    major,
    minor,
    patch,
    prerelease,
    raw: prerelease.length > 0
      ? `${major}.${minor}.${patch}-${prerelease.join(".")}`
      : `${major}.${minor}.${patch}`,
  };
}

describe("version", () => {
  describe("isStable", () => {
    it("is true when prerelease is empty", () => {
      expect(isStable(v(1, 0, 0))).toBe(true);
    });

    it("is false when prerelease has identifiers", () => {
      expect(isStable(v(1, 0, 0, ["rc", "1"]))).toBe(false);
    });
  });

  describe("compareSemVer", () => {
    it("compares major versions", () => {
      expect(compareSemVer(v(2, 0, 0), v(1, 0, 0))).toBeGreaterThan(0);
      expect(compareSemVer(v(1, 0, 0), v(2, 0, 0))).toBeLessThan(0);
    });

    it("compares minor versions when major is equal", () => {
      expect(compareSemVer(v(1, 2, 0), v(1, 1, 0))).toBeGreaterThan(0);
      expect(compareSemVer(v(1, 1, 0), v(1, 2, 0))).toBeLessThan(0);
    });

    it("compares patch versions when major/minor equal", () => {
      expect(compareSemVer(v(1, 0, 2), v(1, 0, 1))).toBeGreaterThan(0);
      expect(compareSemVer(v(1, 0, 1), v(1, 0, 2))).toBeLessThan(0);
    });

    it("returns 0 when both stable and otherwise identical", () => {
      expect(compareSemVer(v(1, 0, 0), v(1, 0, 0))).toBe(0);
    });

    it("stable version is greater than prerelease of same core version", () => {
      expect(compareSemVer(v(1, 0, 0), v(1, 0, 0, ["rc", "1"]))).toBeGreaterThan(0);
      expect(compareSemVer(v(1, 0, 0, ["rc", "1"]), v(1, 0, 0))).toBeLessThan(0);
    });

    it("shorter prerelease identifier list loses when a prefix matches", () => {
      expect(compareSemVer(v(1, 0, 0, ["rc"]), v(1, 0, 0, ["rc", "1"]))).toBeLessThan(0);
      expect(compareSemVer(v(1, 0, 0, ["rc", "1"]), v(1, 0, 0, ["rc"]))).toBeGreaterThan(0);
    });

    it("compares numeric prerelease identifiers numerically", () => {
      expect(compareSemVer(v(1, 0, 0, ["rc", "2"]), v(1, 0, 0, ["rc", "10"]))).toBeLessThan(0);
    });

    it("numeric identifier is lower precedence than alphanumeric", () => {
      expect(compareSemVer(v(1, 0, 0, ["rc", "1"]), v(1, 0, 0, ["rc", "alpha"]))).toBeLessThan(0);
      expect(compareSemVer(v(1, 0, 0, ["rc", "alpha"]), v(1, 0, 0, ["rc", "1"]))).toBeGreaterThan(0);
    });

    it("compares alphanumeric prerelease identifiers lexically", () => {
      expect(compareSemVer(v(1, 0, 0, ["alpha"]), v(1, 0, 0, ["beta"]))).toBeLessThan(0);
      expect(compareSemVer(v(1, 0, 0, ["beta"]), v(1, 0, 0, ["alpha"]))).toBeGreaterThan(0);
    });

    it("returns 0 for identical prerelease identifier lists", () => {
      expect(compareSemVer(v(1, 0, 0, ["rc", "1"]), v(1, 0, 0, ["rc", "1"]))).toBe(0);
    });
  });
});
