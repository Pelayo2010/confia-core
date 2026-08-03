import { describe, expect, it } from "vitest";
import {
  auditTrustNeutrality,
  buildTrustScore,
  emptyTrustProfile,
  fingerprint,
  parseTrustProfile,
  sanitizeTrustExtensions,
  serializeTrustProfile,
  trustProfileFingerprint,
  withTrustMetadata,
  withTrustMetadataList,
  type HubTrustProfile,
} from "../src/index.js";

function profile(overrides: Partial<HubTrustProfile> = {}): HubTrustProfile {
  const base = emptyTrustProfile("e-1", "professional");
  return { ...base, ...overrides };
}

const verified = profile({
  verificationStatus: "verified",
  verificationSources: [{ id: "reg-1", kind: "official_registry", verifiedAt: "2026-07-01T00:00:00.000Z" }],
  licenses: [{ id: "lic-1", name: "Habilitación", authority: "Colegio", verified: true }],
  certifications: [{ id: "cert-1", name: "Especialidad", issuer: "Entidad", verified: true }],
  serviceScope: {
    acceptedSubjectKinds: ["kind-a"],
    subjectRestrictions: [],
    specialties: ["s1", "s2"],
    languages: ["es"],
    accessibilityOptions: ["step_free"],
    insurancesAccepted: ["ins-1"],
  },
  availability: { openingHours: [{ day: 1, opensAt: "09:00", closesAt: "18:00" }], online: true, emergency: true },
  contact: { website: "https://x.test", phone: "+34600000000", email: "a@x.test", address: "Calle 1" },
  dataQuality: { completeness: 0.95, consistency: 0.9, freshnessDays: 20 },
  lastVerifiedAt: "2026-07-08T00:00:00.000Z",
});

describe("modelo canónico", () => {
  it("usa la misma estructura para cualquier entityKind", () => {
    for (const kind of ["professional", "service", "product", "brand", "partner", "manufacturer"]) {
      const p = profile({ entityKind: kind });
      const result = buildTrustScore(p);
      expect(Object.keys(result).sort()).toEqual(["entityId", "explanation", "level", "score"]);
    }
  });

  it("una entidad incompleta puntúa bajo y nunca falla", () => {
    const result = buildTrustScore(profile());
    expect(result.score).toBe(0);
    expect(result.level).toBe("none");
    expect(result.explanation.items.some((i) => i.code === "profile.unverified")).toBe(true);
  });

  it("una entidad verificada y completa puntúa alto", () => {
    const result = buildTrustScore(verified);
    expect(result.score).toBeGreaterThanOrEqual(75);
    expect(result.level).toBe("high");
  });

  it("officialPartner alcanza el nivel official", () => {
    const result = buildTrustScore({ ...verified, verificationStatus: "officialPartner" });
    expect(result.level).toBe("official");
  });
});

describe("neutralidad comercial", () => {
  const commercial = {
    providerId: "prov-9",
    monetizationModel: "sponsored",
    revenue: 1000,
    campaign: { id: "c1", bid: 5 },
  };

  it("providerId y MonetizationModel no alteran el TrustScore", () => {
    const clean = buildTrustScore(verified);
    const dirty = buildTrustScore({ ...verified, extensions: commercial });
    expect(dirty.score).toBe(clean.score);
    expect(dirty.level).toBe(clean.level);
    expect(fingerprint(dirty)).toBe(fingerprint(clean));
  });

  it("dos entidades idénticas con distinto modelo comercial son indistinguibles", () => {
    const a = { ...verified, entityId: "x", extensions: { providerId: "p1", monetizationModel: "affiliate" } };
    const b = { ...verified, entityId: "x", extensions: { providerId: "p2", monetizationModel: "cpc" } };
    expect(serializeTrustProfile(a)).toBe(serializeTrustProfile(b));
    expect(trustProfileFingerprint(a)).toBe(trustProfileFingerprint(b));
    expect(buildTrustScore(a)).toEqual(buildTrustScore(b));
  });

  it("sanitiza claves comerciales de forma recursiva", () => {
    expect(sanitizeTrustExtensions({ a: 1, providerId: "p", nested: { revenue: 3, ok: true } })).toEqual({
      a: 1,
      nested: { ok: true },
    });
  });
});

describe("invariancia del ranking", () => {
  const ranked = [
    { itemId: "a", overallScore: 0.9, rankingScore: 0.9, matchingScore: 0.8, reason: "r1" },
    { itemId: "b", overallScore: 0.4, rankingScore: 0.4, matchingScore: 0.3, reason: "r2" },
  ];

  it("adjuntar confianza no cambia orden ni puntuaciones", () => {
    const enriched = withTrustMetadataList(ranked, (r) =>
      r.itemId === "a" ? profile({ entityId: "a" }) : { ...verified, entityId: "b" },
    );
    const report = auditTrustNeutrality({
      before: ranked,
      after: enriched,
      idOf: (r) => (r as { itemId: string }).itemId,
      commercialVariants: [{ profile: verified, commercial: { providerId: "p", monetizationModel: "cpa" } }],
    });
    expect(report.findings).toEqual([]);
    expect(report.passed).toBe(true);
    expect(enriched.map((r) => (r as { itemId: string }).itemId)).toEqual(["a", "b"]);
  });

  it("FALLA si el TrustScore altera el ranking", () => {
    // Simulación de una implementación incorrecta: reordena y suma confianza.
    const tampered = [...ranked]
      .map((r) => ({ ...r, overallScore: r.overallScore + buildTrustScore(verified).score / 100 }))
      .reverse();
    const report = auditTrustNeutrality({
      before: ranked,
      after: tampered,
      idOf: (r) => (r as { itemId: string }).itemId,
    });
    expect(report.passed).toBe(false);
    expect(report.findings.map((f) => f.code)).toContain("ranking.order_changed");
  });

  it("withTrustMetadata sólo añade la clave trust", () => {
    const out = withTrustMetadata(ranked[0]!, verified);
    expect(out.overallScore).toBe(0.9);
    expect(out.rankingScore).toBe(0.9);
    expect(out.matchingScore).toBe(0.8);
    expect(Object.keys(out).sort()).toEqual(
      ["itemId", "matchingScore", "overallScore", "rankingScore", "reason", "trust"].sort(),
    );
  });
});

describe("explicabilidad", () => {
  it("no produce texto libre y es serializable", () => {
    const { explanation } = buildTrustScore(verified);
    expect(explanation.items.length).toBeGreaterThan(0);
    for (const item of explanation.items) {
      expect(typeof item.code).toBe("string");
      expect(["positive", "neutral", "negative"]).toContain(item.contribution);
      expect(Number.isFinite(item.weight)).toBe(true);
    }
    expect(JSON.parse(JSON.stringify(explanation))).toEqual(explanation);
  });

  it("señala datos incompletos y verificación obsoleta", () => {
    const stale = { ...verified, dataQuality: { completeness: 0.2, consistency: 0.3, freshnessDays: 900 } };
    const codes = buildTrustScore(stale).explanation.items.map((i) => i.code);
    expect(codes).toContain("data.incomplete");
    expect(codes).toContain("data.inconsistent");
    expect(codes).toContain("verification.stale");
  });
});

describe("serialización", () => {
  it("es estable frente al orden de claves", () => {
    const a = { ...verified };
    const b = JSON.parse(JSON.stringify({ dataQuality: verified.dataQuality, ...verified })) as HubTrustProfile;
    expect(serializeTrustProfile(a)).toBe(serializeTrustProfile(b));
  });

  it("parseTrustProfile devuelve Result y nunca lanza", () => {
    expect(parseTrustProfile("{{").ok).toBe(false);
    expect(parseTrustProfile("[]").ok).toBe(false);
    const round = parseTrustProfile(serializeTrustProfile(verified));
    expect(round.ok).toBe(true);
    if (round.ok) expect(round.value.entityId).toBe("e-1");
  });
});

describe("independencia de dominio", () => {
  it("el código fuente del paquete no menciona conceptos de PetMind", async () => {
    const { readdirSync, readFileSync } = await import("node:fs");
    const dir = new URL("../src/", import.meta.url);
    const forbidden = /\b(species|breed|pet|petmind|walk|veterinary|vet|dog|cat|owner)\b/i;
    for (const file of readdirSync(dir)) {
      const content = readFileSync(new URL(file, dir), "utf8");
      const offending = content
        .split("\n")
        .filter((line) => {
          const t = line.trimStart();
          return !t.startsWith("//") && !t.startsWith("*") && !t.startsWith("/*");
        })
        .filter((line) => forbidden.test(line));
      expect(offending, `${file}: ${offending.join(" | ")}`).toEqual([]);
    }
  });
});