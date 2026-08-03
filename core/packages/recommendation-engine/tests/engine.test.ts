import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import {
  buildCatalog,
  compareRanked,
  composeCatalog,
  createCollectingAuditor,
  createRecommendationEngine,
  createTrustProvider,
  defineEntityAdapter,
  deny,
  fromPercentScore,
  hasTrust,
  parsePlan,
  serializePlan,
  toAttributeBag,
  validateConfiguration,
  type Catalog,
  type Entity,
  type RecommendationConfiguration,
  type RecommendationContext,
  type RecommendationPlan,
} from "../src/index.js";

// ── Dominio simulado A: servicios agendables ───────────────────────────────
const configurationA: RecommendationConfiguration = {
  id: "domain-alpha",
  version: "1.0.0",
  entityKinds: ["alpha-service"],
  capabilities: [{ id: "remote" }, { id: "onsite" }],
  signals: [
    { id: "urgency", source: { type: "parameter", parameter: "urgency", normalize: { min: 0, max: 10 } } },
  ],
  policies: [
    {
      id: "min-capacity",
      stage: "eligibility",
      evaluate: ({ entity }) =>
        (entity.attributes["capacity"] as number) > 0 ? { allowed: true } : deny("no-capacity"),
    },
  ],
  matching: {
    rules: [
      { id: "area", attribute: "areas", operator: "includesAny", contextAttribute: "area", weight: 3 },
      { id: "level", attribute: "level", operator: "gte", contextAttribute: "minLevel", weight: 1 },
    ],
  },
  ranking: {
    factors: [
      { id: "match", weight: 3, source: { type: "matching" } },
      { id: "urgency", weight: 1, source: { type: "signal", signalId: "urgency" } },
      { id: "trust", weight: 2, source: { type: "trust" } },
    ],
  },
};

const catalogA: Catalog = buildCatalog([
  {
    id: "a-1",
    kind: "alpha-service",
    providerId: "p1",
    attributes: { areas: ["north", "south"], level: 4, capacity: 2 },
    capabilities: ["remote"],
  },
  {
    id: "a-2",
    kind: "alpha-service",
    providerId: "p1",
    attributes: { areas: ["north"], level: 2, capacity: 5 },
    capabilities: ["remote", "onsite"],
  },
  {
    id: "a-3",
    kind: "alpha-service",
    attributes: { areas: ["west"], level: 9, capacity: 0 },
    capabilities: ["onsite"],
  },
]);

const contextA: RecommendationContext = {
  requestId: "req-a",
  requestedAt: 1_700_000_000_000 as never,
  subjectAttributes: { area: ["north"], minLevel: 3 },
  parameters: { urgency: 8 },
  requestedKinds: ["alpha-service"],
};

// ── Dominio simulado B: artículos de catálogo ──────────────────────────────
const configurationB: RecommendationConfiguration = {
  id: "domain-beta",
  version: "2.3.1",
  entityKinds: ["beta-item", "beta-bundle"],
  matching: {
    rules: [
      { id: "tagMatch", attribute: "labels", operator: "includesAll", contextAttribute: "labels", weight: 2 },
      { id: "inStock", attribute: "stock", operator: "gte", value: 1, weight: 1, required: true },
    ],
  },
  ranking: {
    factors: [
      { id: "match", weight: 1, source: { type: "matching" } },
      { id: "rating", weight: 1, source: { type: "attribute", attribute: "rating", normalize: { min: 0, max: 5 } } },
    ],
  },
  defaultLimit: 2,
};

const catalogB: Catalog = buildCatalog([
  { id: "b-1", kind: "beta-item", attributes: { labels: ["x", "y"], stock: 4, rating: 5 } },
  { id: "b-2", kind: "beta-item", attributes: { labels: ["x"], stock: 9, rating: 3 } },
  { id: "b-3", kind: "beta-bundle", attributes: { labels: ["x", "y"], stock: 0, rating: 5 } },
  { id: "b-4", kind: "beta-item", attributes: { labels: ["x", "y"], stock: 2, rating: 1 } },
]);

const contextB: RecommendationContext = {
  requestId: "req-b",
  requestedAt: 1_700_000_000_000 as never,
  subjectAttributes: { labels: ["x", "y"] },
};

function planOf(
  configuration: RecommendationConfiguration,
  catalog: Catalog,
  context: RecommendationContext,
): RecommendationPlan {
  const engine = createRecommendationEngine(configuration);
  expect(engine.ok).toBe(true);
  if (!engine.ok) throw new Error("unreachable");
  const plan = engine.value.recommend({ catalog, context });
  expect(plan.ok).toBe(true);
  if (!plan.ok) throw new Error("unreachable");
  return plan.value;
}

describe("configuración", () => {
  it("acepta una configuración válida", () => {
    expect(validateConfiguration(configurationA).ok).toBe(true);
  });

  it("rechaza sin lanzar: ids duplicados, señal inexistente y ranking vacío", () => {
    const bad = validateConfiguration({
      id: "",
      version: "",
      entityKinds: [],
      signals: [
        { id: "s", source: { type: "constant", value: 1 } },
        { id: "s", source: { type: "constant", value: 1 } },
      ],
      matching: { rules: [] },
      ranking: { factors: [] },
    });
    expect(bad.ok).toBe(false);
    if (bad.ok) return;
    expect(bad.error.code).toBe("RECOMMENDATION_CONFIGURATION_INVALID");
    expect(bad.error.message).toContain("identificadores duplicados");
  });

  it("un motor mal configurado devuelve Result y no lanza", () => {
    const engine = createRecommendationEngine({ ...configurationA, entityKinds: [] });
    expect(engine.ok).toBe(false);
  });
});

describe("el mismo motor sirve a dominios distintos sólo por configuración", () => {
  it("dominio alpha", () => {
    const plan = planOf(configurationA, catalogA, contextA);
    expect(plan.results.map((r) => r.entityId)).toEqual(["a-1", "a-2"]);
    // a-3 cae por política de elegibilidad (capacidad 0)
    expect(plan.discarded.some((d) => d.entityId === "a-3" && d.code === "policy.rejected")).toBe(true);
  });

  it("dominio beta, con regla obligatoria y defaultLimit", () => {
    const plan = planOf(configurationB, catalogB, contextB);
    expect(plan.results).toHaveLength(2);
    expect(plan.results[0]?.entityId).toBe("b-1");
    expect(plan.discarded.some((d) => d.entityId === "b-3" && d.stage === "matching")).toBe(true);
    expect(plan.discarded.some((d) => d.code === "selection.truncated")).toBe(true);
  });

  it("un tercer dominio simulado funciona sin tocar el motor", () => {
    const plan = planOf(
      {
        id: "domain-gamma",
        version: "0.1.0",
        entityKinds: ["gamma-track"],
        matching: { rules: [] },
        ranking: { factors: [{ id: "c", weight: 1, source: { type: "constant", value: 0.5 } }] },
      },
      buildCatalog([{ id: "g-1", kind: "gamma-track", attributes: {} }]),
      { requestId: "req-g", requestedAt: 1 as never },
    );
    expect(plan.results.map((r) => r.entityId)).toEqual(["g-1"]);
    expect(plan.results[0]?.explanation.codes).toContain("matching.noRulesApplied");
  });
});

describe("determinismo y estabilidad", () => {
  it("misma entrada ⇒ mismo planId y mismo orden", () => {
    const first = planOf(configurationA, catalogA, contextA);
    const second = planOf(configurationA, catalogA, contextA);
    expect(second.planId).toBe(first.planId);
    expect(serializePlan(second)).toBe(serializePlan(first));
  });

  it("el orden del catálogo no altera el resultado", () => {
    const reversed: Catalog = { entities: [...catalogA.entities].reverse() };
    expect(planOf(configurationA, reversed, contextA).planId).toBe(
      planOf(configurationA, catalogA, contextA).planId,
    );
  });

  it("empates se rompen por entityId ascendente", () => {
    expect(compareRanked({ score: 0.5, entityId: "z" }, { score: 0.5, entityId: "a" })).toBeGreaterThan(0);
    expect(compareRanked({ score: 0.9, entityId: "z" }, { score: 0.5, entityId: "a" })).toBeLessThan(0);
  });

  it("no usa el reloj del sistema: generatedAt viene del contexto", () => {
    const plan = planOf(configurationA, catalogA, { ...contextA, requestedAt: 42 as never });
    expect(plan.generatedAt).toBe(42);
  });
});

describe("serialización", () => {
  it("es estable frente al orden de claves y reversible", () => {
    const plan = planOf(configurationB, catalogB, contextB);
    const raw = serializePlan(plan);
    const parsed = parsePlan(raw);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(serializePlan(parsed.value)).toBe(raw);
  });

  it("parsePlan devuelve Result y nunca lanza", () => {
    expect(parsePlan("no-json").ok).toBe(false);
    expect(parsePlan("[]").ok).toBe(false);
    expect(parsePlan('{"planId":1}').ok).toBe(false);
  });
});

describe("compatibilidad con Trust (opcional)", () => {
  const trustProvider = createTrustProvider("hub-trust-like", (entity: Entity) =>
    entity.id === "a-2" ? { score: fromPercentScore(100), level: "high" } : { score: fromPercentScore(10) },
  );

  it("sin proveedor de confianza el motor funciona exactamente igual", () => {
    const withoutTrustFactor: RecommendationConfiguration = {
      ...configurationA,
      ranking: { factors: configurationA.ranking.factors.filter((f) => f.source.type !== "trust") },
    };
    const a = planOf(configurationA, catalogA, contextA); // declara trust, no hay provider
    const b = planOf(withoutTrustFactor, catalogA, contextA); // ni siquiera lo declara
    expect(a.results.map((r) => [r.entityId, r.rankingScore])).toEqual(
      b.results.map((r) => [r.entityId, r.rankingScore]),
    );
    expect(a.trustApplied).toBe(false);
    expect(hasTrust(configurationA)).toBe(false);
  });

  it("con proveedor, la confianza entra en el ranking y queda explicada", () => {
    const plan = planOf({ ...configurationA, trust: { provider: trustProvider } }, catalogA, contextA);
    expect(plan.trustApplied).toBe(true);
    expect(plan.results.map((r) => r.entityId)).toEqual(["a-2", "a-1"]);
    expect(plan.results[0]?.trust?.level).toBe("high");
    expect(plan.results[0]?.explanation.codes).toContain("trust.applied");
  });

  it("trust.required descarta entidades sin confianza evaluable", () => {
    const partial = createTrustProvider("partial", (entity) =>
      entity.id === "a-1" ? { score: 1 } : undefined,
    );
    const plan = planOf(
      { ...configurationA, trust: { provider: partial, required: true } },
      catalogA,
      contextA,
    );
    expect(plan.results.map((r) => r.entityId)).toEqual(["a-1"]);
    expect(plan.discarded.some((d) => d.code === "trust.unavailable")).toBe(true);
  });
});

describe("explicabilidad", () => {
  it("expone matching, ranking y códigos cerrados sin texto libre", () => {
    const plan = planOf(configurationA, catalogA, contextA);
    const first = plan.results[0];
    expect(first).toBeDefined();
    if (first === undefined) return;
    expect(first.explanation.matching.rules.map((r) => r.ruleId)).toEqual(["area", "level"]);
    expect(first.explanation.ranking.factors.map((f) => f.factorId)).toEqual(["match", "urgency", "trust"]);
    expect(first.explanation.ranking.factors.find((f) => f.factorId === "trust")?.code).toBe(
      "ranking.factorSkipped",
    );
    for (const code of first.explanation.codes) expect(code).toMatch(/^[a-z]+\.[A-Za-z]+$/);
    expect(JSON.parse(JSON.stringify(first.explanation))).toEqual(first.explanation);
  });

  it("las políticas quedan trazadas con código estable", () => {
    const plan = planOf(configurationA, catalogA, contextA);
    const rejected = plan.discarded.find((d) => d.entityId === "a-3");
    expect(rejected?.reasonCode).toBe("no-capacity");
  });
});

describe("compatibilidad con RecommendationAuditor", () => {
  it("registra una traza por etapa y el plan final", () => {
    const auditor = createCollectingAuditor();
    const engine = createRecommendationEngine(configurationA);
    if (!engine.ok) throw new Error("unreachable");
    const plan = engine.value.recommend({ catalog: catalogA, context: contextA, auditor });
    expect(plan.ok).toBe(true);
    expect(auditor.events.map((e) => e.stage)).toEqual([
      "signals",
      "triggers",
      "eligibility",
      "guardrails",
      "matching",
      "trust",
      "ranking",
      "selection",
      "plan",
    ]);
    expect(auditor.plans).toHaveLength(1);
  });

  it("el resultado es idéntico con y sin auditor", () => {
    const auditor = createCollectingAuditor();
    const engine = createRecommendationEngine(configurationA);
    if (!engine.ok) throw new Error("unreachable");
    const withAuditor = engine.value.recommend({ catalog: catalogA, context: contextA, auditor });
    const without = engine.value.recommend({ catalog: catalogA, context: contextA });
    expect(withAuditor.ok && without.ok).toBe(true);
    if (!withAuditor.ok || !without.ok) return;
    expect(serializePlan(withAuditor.value)).toBe(serializePlan(without.value));
  });
});

describe("adaptadores de dominio", () => {
  it("convierten objetos propios en entidades sin que el motor los conozca", () => {
    interface SourceRow {
      readonly code: string;
      readonly labels: string[];
      readonly stock: number;
      readonly rating: number;
      readonly nested: { readonly ignored: true };
    }
    const adapter = defineEntityAdapter<SourceRow>({
      kind: "beta-item",
      providerId: "external",
      idOf: (row) => row.code,
      attributesOf: (row) => toAttributeBag({ labels: row.labels, stock: row.stock, rating: row.rating, nested: row.nested }),
    });
    const entities = adapter.toEntities([
      { code: "b-1", labels: ["x", "y"], stock: 4, rating: 5, nested: { ignored: true } },
    ]);
    expect(entities[0]?.attributes["nested"]).toBeUndefined();
    const catalog = composeCatalog([entities], [{ id: "external", kinds: ["beta-item"] }]);
    const plan = planOf(configurationB, catalog, contextB);
    expect(plan.results[0]?.providerId).toBe("external");
  });
});

describe("independencia del dominio", () => {
  it("el código fuente no menciona ningún dominio concreto", () => {
    const forbidden =
      /\b(pet|pets|dog|dogs|cat|cats|breed|breeds|species|vet|veterinary|nutrition|nutor|mental|bipolar|wellness|petmind|owner|walker|groom)\b/i;
    const dir = new URL("../src/", import.meta.url).pathname;
    const files = readdirSync(dir).filter((f) => f.endsWith(".ts"));
    expect(files.length).toBeGreaterThan(10);
    for (const file of files) {
      const offending = readFileSync(join(dir, file), "utf8")
        .split("\n")
        .filter((line) => {
          const t = line.trimStart();
          return !t.startsWith("//") && !t.startsWith("*") && !t.startsWith("/*");
        })
        .filter((line) => forbidden.test(line));
      expect(offending, `${file}: ${offending.join(" | ")}`).toEqual([]);
    }
  });

  it("sólo depende de paquetes del Core", () => {
    const pkg = JSON.parse(
      readFileSync(new URL("../package.json", import.meta.url).pathname, "utf8"),
    ) as { dependencies?: Record<string, string> };
    for (const dep of Object.keys(pkg.dependencies ?? {})) {
      expect(dep.startsWith("@pelayo2010/")).toBe(true);
    }
    expect(Object.keys(pkg.dependencies ?? {})).toEqual(["@pelayo2010/types"]);
  });
});