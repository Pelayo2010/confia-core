import { describe, expect, it } from "vitest";
import {
  DEFAULT_TRUST_WEIGHTS,
  FORBIDDEN_TRUST_INPUT_KEYS,
  PROTECTED_SCORE_KEYS,
  buildTrustScore,
  canonicalize,
  emptyTrustProfile,
  explanationItem,
  isForbiddenTrustKey,
  serializeTrustScore,
  stableStringify,
  toTrustMetadata,
} from "@pelayo2010/hub-trust";
import type { HubTrustProfile } from "@pelayo2010/hub-trust";

describe("DEFAULT_TRUST_WEIGHTS", () => {
  it("suma 1 y expone las cinco dimensiones", () => {
    const total =
      DEFAULT_TRUST_WEIGHTS.verification +
      DEFAULT_TRUST_WEIGHTS.completeness +
      DEFAULT_TRUST_WEIGHTS.consistency +
      DEFAULT_TRUST_WEIGHTS.credentials +
      DEFAULT_TRUST_WEIGHTS.freshness;
    expect(total).toBeCloseTo(1, 10);
    expect(Object.keys(DEFAULT_TRUST_WEIGHTS).sort()).toEqual(
      ["completeness", "consistency", "credentials", "freshness", "verification"].sort(),
    );
  });
});

describe("FORBIDDEN_TRUST_INPUT_KEYS", () => {
  it("incluye claves comerciales conocidas", () => {
    expect(FORBIDDEN_TRUST_INPUT_KEYS).toContain("provider");
    expect(FORBIDDEN_TRUST_INPUT_KEYS).toContain("commission");
    expect(FORBIDDEN_TRUST_INPUT_KEYS).toContain("sponsored");
    expect(FORBIDDEN_TRUST_INPUT_KEYS.length).toBeGreaterThan(5);
  });
});

describe("isForbiddenTrustKey", () => {
  it("detecta claves prohibidas case-insensitive", () => {
    expect(isForbiddenTrustKey("Provider")).toBe(true);
    expect(isForbiddenTrustKey("MONETIZATIONMODEL")).toBe(true);
    expect(isForbiddenTrustKey("specialty")).toBe(false);
  });
});

describe("PROTECTED_SCORE_KEYS", () => {
  it("protege los campos de scoring de ranking/matching", () => {
    expect(PROTECTED_SCORE_KEYS).toEqual(
      expect.arrayContaining(["overallScore", "rankingScore", "matchingScore", "matchScore", "score"]),
    );
  });
});

describe("canonicalize", () => {
  it("ordena claves recursivamente y filtra undefined", () => {
    const input = { b: 2, a: { d: 4, c: 3 }, u: undefined };
    expect(canonicalize(input)).toEqual({ a: { c: 3, d: 4 }, b: 2 });
  });

  it("convierte NaN/Infinity en null y mapea arrays", () => {
    expect(canonicalize([1, NaN, Infinity])).toEqual([1, null, null]);
    expect(canonicalize(null)).toBeNull();
    expect(canonicalize(undefined)).toBeNull();
  });
});

describe("stableStringify", () => {
  it("produce el mismo string sin importar el orden de inserción", () => {
    const a = stableStringify({ x: 1, y: 2 });
    const b = stableStringify({ y: 2, x: 1 });
    expect(a).toBe(b);
    expect(a).toBe('{"x":1,"y":2}');
  });
});

describe("explanationItem", () => {
  it("redondea el peso a 4 decimales", () => {
    const item = explanationItem("data.complete", "positive", 0.123456789, 0.9);
    expect(item).toEqual({ code: "data.complete", contribution: "positive", weight: 0.1235, value: 0.9 });
  });

  it("omite value cuando no se proporciona", () => {
    const item = explanationItem("hours.missing", "neutral", 0);
    expect(item).toEqual({ code: "hours.missing", contribution: "neutral", weight: 0 });
    expect("value" in item).toBe(false);
  });
});

function verifiedProfile(): HubTrustProfile {
  return {
    ...emptyTrustProfile("entity-1", "professional"),
    verificationStatus: "verified",
    licenses: [{ id: "l1", name: "Lic", authority: "Colegio", verified: true }],
    dataQuality: { completeness: 0.9, consistency: 0.9 },
  };
}

describe("serializeTrustScore", () => {
  it("serializa el resultado del score de forma estable y determinista", () => {
    const score = buildTrustScore(verifiedProfile());
    const serialized = serializeTrustScore(score);
    expect(serialized).toBe(stableStringify(score));
    expect(serialized).toBe(serializeTrustScore(buildTrustScore(verifiedProfile())));
    expect(JSON.parse(serialized)).toMatchObject({ entityId: "entity-1" });
  });
});

describe("toTrustMetadata", () => {
  it("expone score, nivel, explicación y fingerprint del perfil", () => {
    const profile = verifiedProfile();
    const score = buildTrustScore(profile);
    const metadata = toTrustMetadata(profile, score);
    expect(metadata.trustProfile).toBe(profile);
    expect(metadata.trustScore).toBe(score.score);
    expect(metadata.trustLevel).toBe(score.level);
    expect(metadata.trustExplanation).toBe(score.explanation);
    expect(typeof metadata.trustProfileFingerprint).toBe("string");
    expect(metadata.trustProfileFingerprint.length).toBeGreaterThan(0);
  });
});
