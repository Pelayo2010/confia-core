import { describe, expect, it } from "vitest";

import {
  ALLOW,
  PIPELINE_STAGES,
  canonicalize,
  capabilitiesOf,
  computeSignals,
  contextDigestInput,
  createMatchingEngine,
  createNoopAuditor,
  createRankingEngine,
  effectiveLimit,
  fingerprint,
  matchEntity,
  mergeCodes,
  missingCapabilities,
  planFingerprint,
  policyApplies,
  rankEntity,
  readAttribute,
  runPipeline,
  signalValue,
  stableStringify,
  type Entity,
  type RecommendationConfiguration,
  type RecommendationContext,
  type RecommendationPolicy,
} from "@pelayo2010/recommendation-engine";

const entity: Entity = {
  id: "e-1",
  kind: "widget",
  attributes: { level: 4, areas: ["north", "south"], stock: 3 },
  capabilities: ["remote", "chat"],
};

const context: RecommendationContext = {
  requestId: "req-1",
  requestedAt: 1_700_000_000_000 as never,
  subjectAttributes: { area: ["north"], minLevel: 3 },
  parameters: { urgency: 8 },
  requestedKinds: ["widget"],
  requiredCapabilities: ["remote"],
  limit: 1,
};

describe("readAttribute", () => {
  it("lee un atributo existente y devuelve undefined si no existe o no hay bolsa", () => {
    expect(readAttribute(entity.attributes, "level")).toBe(4);
    expect(readAttribute(entity.attributes, "nope")).toBeUndefined();
    expect(readAttribute(undefined, "level")).toBeUndefined();
  });
});

describe("effectiveLimit / contextDigestInput", () => {
  it("acota al límite del contexto o al tamaño del catálogo", () => {
    expect(effectiveLimit(context, 10)).toBe(1);
    expect(effectiveLimit({ ...context, limit: undefined }, 10)).toBe(10);
    expect(effectiveLimit({ ...context, limit: -1 }, 10)).toBe(10);
  });

  it("produce una proyección estable, ordenada y con valores por defecto", () => {
    const digest = contextDigestInput(context);
    expect(digest["requestedKinds"]).toEqual(["widget"]);
    expect(digest["requiredCapabilities"]).toEqual(["remote"]);
    const bare = contextDigestInput({ requestId: "x", requestedAt: 1 as never });
    expect(bare["subjectId"]).toBeNull();
    expect(bare["parameters"]).toEqual({});
  });
});

describe("capabilitiesOf / missingCapabilities", () => {
  it("expone las capacidades como conjunto", () => {
    const caps = capabilitiesOf(entity);
    expect(caps.has("remote")).toBe(true);
    expect(caps.has("onsite")).toBe(false);
  });

  it("calcula las capacidades exigidas y no declaradas, ordenadas", () => {
    expect(missingCapabilities(entity, ["chat", "onsite", "video"])).toEqual(["onsite", "video"]);
    expect(missingCapabilities(entity, ["remote"])).toEqual([]);
  });
});

describe("computeSignals / signalValue", () => {
  it("calcula señales por fuente y resuelve fallback si no aplica", () => {
    const signals = computeSignals(
      [
        { id: "urgency", source: { type: "parameter", parameter: "urgency", normalize: { min: 0, max: 10 } } },
        { id: "constant", source: { type: "constant", value: 1 } },
        { id: "unresolved", source: { type: "contextAttribute", attribute: "missing" }, fallback: 0.5 },
        { id: "hasCap", source: { type: "capabilityRequested", capability: "remote" } },
      ],
      context,
    );
    expect(signals["urgency"]?.value).toBe(0.8);
    expect(signals["constant"]?.value).toBe(1);
    expect(signals["unresolved"]?.resolved).toBe(false);
    expect(signals["unresolved"]?.value).toBe(0.5);
    expect(signals["hasCap"]?.value).toBe(1);
    expect(signalValue(signals, "urgency")).toBe(0.8);
    expect(signalValue(signals, "nope", 0.42)).toBe(0.42);
  });
});

describe("ALLOW / policyApplies", () => {
  const policy: RecommendationPolicy = {
    id: "p1",
    stage: "eligibility",
    appliesToKinds: ["widget"],
    evaluate: () => ALLOW,
  };

  it("ALLOW es un veredicto positivo reutilizable", () => {
    expect(ALLOW).toEqual({ allowed: true });
    expect(policy.evaluate({ entity, context, signals: {} })).toEqual(ALLOW);
  });

  it("policyApplies filtra por clase de entidad, sin filtro aplica a todo", () => {
    expect(policyApplies(policy, entity)).toBe(true);
    expect(policyApplies(policy, { ...entity, kind: "gadget" })).toBe(false);
    expect(policyApplies({ ...policy, appliesToKinds: undefined }, { ...entity, kind: "gadget" })).toBe(true);
  });
});

describe("mergeCodes", () => {
  it("une grupos de códigos preservando orden y sin duplicados", () => {
    expect(
      mergeCodes(["kind.requested", "capability.satisfied"], ["capability.satisfied", "policy.eligible"]),
    ).toEqual(["kind.requested", "capability.satisfied", "policy.eligible"]);
    expect(mergeCodes([], [])).toEqual([]);
  });
});

describe("matchEntity / createMatchingEngine", () => {
  const config = {
    rules: [
      { id: "area", attribute: "areas", operator: "includesAny" as const, contextAttribute: "area", weight: 3 },
      { id: "level", attribute: "level", operator: "gte" as const, contextAttribute: "minLevel", weight: 1, required: true },
    ],
  };

  it("calcula score, explicación y elimina si una regla obligatoria falla", () => {
    const result = matchEntity(config, entity, context);
    expect(result.eliminated).toBe(false);
    expect(result.score).toBe(1);
    expect(result.explanation.rules.map((r) => r.ruleId)).toEqual(["area", "level"]);

    const failing = matchEntity(config, { ...entity, attributes: { ...entity.attributes, level: 1 } }, context);
    expect(failing.eliminated).toBe(true);
    expect(failing.explanation.codes).toContain("matching.requiredRuleUnmatched");
  });

  it("sin reglas aplicables devuelve el score neutral", () => {
    const noRules = matchEntity({ rules: [] }, entity, context);
    expect(noRules.score).toBe(1);
    expect(noRules.explanation.codes).toEqual(["matching.noRulesApplied"]);
  });

  it("createMatchingEngine delega en matchEntity", () => {
    const engine = createMatchingEngine(config);
    expect(engine.match(entity, context)).toEqual(matchEntity(config, entity, context));
  });
});

describe("rankEntity / createRankingEngine", () => {
  const config = {
    factors: [
      { id: "match", weight: 3, source: { type: "matching" as const } },
      { id: "constant", weight: 1, source: { type: "constant" as const, value: 0.5 } },
      { id: "trust", weight: 2, source: { type: "trust" as const } },
    ],
  };

  it("combina factores ponderados y omite los no disponibles sin contar su peso", () => {
    const result = rankEntity(config, { entity, matchingScore: 1, signals: {} });
    // (3*1 + 1*0.5) / 4 = 0.875 ; trust se omite (no hay assessment)
    expect(result.score).toBe(0.875);
    expect(result.explanation.factors.find((f) => f.factorId === "trust")?.code).toBe("ranking.factorSkipped");
    expect(result.explanation.factors.find((f) => f.factorId === "match")?.code).toBe("ranking.factorApplied");
  });

  it("usa el neutralScore cuando ningún factor aplica", () => {
    const result = rankEntity({ factors: [{ id: "trust", weight: 1, source: { type: "trust" } }], neutralScore: 0.3 }, {
      entity,
      matchingScore: 1,
      signals: {},
    });
    expect(result.score).toBe(0.3);
  });

  it("createRankingEngine expone rank y sort en orden canónico", () => {
    const engine = createRankingEngine(config);
    const a = engine.rank({ entity: { ...entity, id: "b" }, matchingScore: 0.5, signals: {} });
    const b = engine.rank({ entity: { ...entity, id: "a" }, matchingScore: 0.5, signals: {} });
    const sorted = engine.sort([a, b]);
    expect(sorted.map((r) => r.entityId)).toEqual(["a", "b"]);
  });
});

describe("createNoopAuditor", () => {
  it("no lanza y no acumula nada observable", () => {
    const auditor = createNoopAuditor();
    expect(() =>
      auditor.record({
        requestId: "r",
        configurationId: "c",
        stage: "signals",
        at: 1 as never,
        inputCount: 0,
        outputCount: 0,
      }),
    ).not.toThrow();
    expect(() => auditor.complete?.({} as never)).not.toThrow();
  });
});

describe("canonicalize / stableStringify / fingerprint / planFingerprint", () => {
  it("canonicaliza ordenando claves recursivamente e ignora undefined", () => {
    expect(canonicalize({ b: 1, a: { d: 2, c: undefined } })).toEqual({ a: { d: 2 }, b: 1 });
    expect(canonicalize([{ b: 1, a: 2 }])).toEqual([{ a: 2, b: 1 }]);
  });

  it("stableStringify es independiente del orden de inserción de claves", () => {
    expect(stableStringify({ b: 1, a: 2 })).toBe(stableStringify({ a: 2, b: 1 }));
    expect(stableStringify({ a: 1 })).not.toBe(stableStringify({ a: 2 }));
  });

  it("fingerprint es determinista y sensible al contenido", () => {
    const h1 = fingerprint("hola");
    const h2 = fingerprint("hola");
    const h3 = fingerprint("adios");
    expect(h1).toBe(h2);
    expect(h1).not.toBe(h3);
    expect(h1).toMatch(/^[0-9a-f]{8}$/);
  });

  it("planFingerprint deriva de stableStringify + fingerprint", () => {
    const body = { requestId: "r", generatedAt: 1 } as never;
    expect(planFingerprint(body)).toBe(fingerprint(stableStringify(body)));
  });
});

describe("PIPELINE_STAGES / runPipeline", () => {
  it("declara las etapas canónicas en orden", () => {
    expect(PIPELINE_STAGES).toEqual([
      "signals",
      "triggers",
      "eligibility",
      "guardrails",
      "matching",
      "ranking",
      "trust",
      "selection",
    ]);
  });

  it("ejecuta el pipeline completo y produce un plan determinista y trazado", () => {
    const configuration: RecommendationConfiguration = {
      id: "cfg-1",
      version: "1.0.0",
      entityKinds: ["widget"],
      capabilities: [{ id: "remote" }],
      matching: {
        rules: [{ id: "area", attribute: "areas", operator: "includesAny", contextAttribute: "area", weight: 1 }],
      },
      ranking: { factors: [{ id: "match", weight: 1, source: { type: "matching" } }] },
    };
    const matchingEngine = createMatchingEngine(configuration.matching);
    const rankingEngine = createRankingEngine(configuration.ranking);
    const catalog = { entities: [entity] };

    const plan = runPipeline({ configuration, matching: matchingEngine, ranking: rankingEngine, catalog, context });

    expect(plan.results.map((r) => r.entityId)).toEqual(["e-1"]);
    expect(plan.trace.map((t) => t.stage)).toEqual([
      "signals",
      "triggers",
      "eligibility",
      "guardrails",
      "matching",
      "trust",
      "ranking",
      "selection",
    ]);
    expect(plan.planId).toHaveLength(8);

    const again = runPipeline({ configuration, matching: matchingEngine, ranking: rankingEngine, catalog, context });
    expect(again.planId).toBe(plan.planId);
  });

  it("descarta entidades sin las capacidades exigidas por el contexto", () => {
    const configuration: RecommendationConfiguration = {
      id: "cfg-2",
      version: "1.0.0",
      entityKinds: ["widget"],
      capabilities: [{ id: "video" }],
      matching: { rules: [] },
      ranking: { factors: [{ id: "match", weight: 1, source: { type: "matching" } }] },
    };
    const plan = runPipeline({
      configuration,
      matching: createMatchingEngine(configuration.matching),
      ranking: createRankingEngine(configuration.ranking),
      catalog: { entities: [entity] },
      context: { ...context, requiredCapabilities: ["video"] },
    });
    expect(plan.results).toEqual([]);
    expect(plan.discarded.some((d) => d.entityId === "e-1" && d.code === "capability.missing")).toBe(true);
  });
});
