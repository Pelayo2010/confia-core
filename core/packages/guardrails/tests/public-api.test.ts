import { describe, expect, it } from "vitest";
import { POLICY_ORDER, comparePolicy, definePattern } from "@pelayo2010/guardrails";

describe("POLICY_ORDER", () => {
  it("define el orden de severidad creciente allow < flag < block", () => {
    expect(POLICY_ORDER).toEqual(["allow", "flag", "block"]);
  });
});

describe("comparePolicy", () => {
  it("devuelve negativo, cero o positivo según severidad relativa", () => {
    expect(comparePolicy("allow", "block")).toBeLessThan(0);
    expect(comparePolicy("block", "allow")).toBeGreaterThan(0);
    expect(comparePolicy("flag", "flag")).toBe(0);
  });

  it("permite ordenar un array de políticas por severidad", () => {
    const policies = ["block", "allow", "flag", "allow"] as const;
    expect([...policies].sort(comparePolicy)).toEqual(["allow", "allow", "flag", "block"]);
  });
});

describe("definePattern", () => {
  it("aplica valores por defecto target='normalized' y weight=1", () => {
    const pattern = definePattern({ id: "p1", policy: "flag", matcher: /foo/ });
    expect(pattern).toMatchObject({ id: "p1", policy: "flag", target: "normalized", weight: 1 });
    expect(pattern.matcher).toBeInstanceOf(RegExp);
  });

  it("respeta target y weight explícitos sin sobrescribirlos", () => {
    const pattern = definePattern({
      id: "p2",
      policy: "block",
      matcher: (text: string) => text.includes("x"),
      target: "raw",
      weight: 5,
      description: "custom",
      tags: ["t1"],
    });
    expect(pattern).toEqual({
      id: "p2",
      policy: "block",
      matcher: pattern.matcher,
      target: "raw",
      weight: 5,
      description: "custom",
      tags: ["t1"],
    });
    expect(typeof pattern.matcher).toBe("function");
  });
});
