// M-1 · Paridad semántica de la serialización canónica replicada.
//
// `hub-trust` y `recommendation-engine` mantienen copias propias de
// `canonicalize` / `stableStringify` / `fingerprint` porque no pueden depender
// entre sí ni de `runtime` (ADR-003, ADR-005). Este test convierte esa
// duplicación en un contrato verificado: mismo orden canónico, mismo hash y
// divergencias documentadas explícitamente. Si alguien toca una copia y no la
// otra, este test falla antes de publicar.
import { describe, expect, it } from "vitest";
import {
  canonicalize as hubCanonicalize,
  fingerprint as hubFingerprint,
  stableStringify as hubStableStringify,
} from "@pelayo2010/hub-trust";
import {
  canonicalize as engineCanonicalize,
  fingerprint as engineFingerprint,
  stableStringify as engineStableStringify,
} from "@pelayo2010/recommendation-engine";

/** Corpus determinista: sin dependencias, sin aleatoriedad real. */
function corpus(): unknown[] {
  const values: unknown[] = [
    null,
    true,
    false,
    0,
    -0,
    1,
    -17.25,
    "",
    "texto",
    "🙂 acentós",
    [],
    {},
    [1, 2, 3],
    [null, "a", { b: 1 }],
    { z: 1, a: 2, m: { y: [3, 2, 1], b: "x" } },
    { a: undefined, b: 1 },
    { nested: { deep: { deeper: [{ k: "v" }, null, 4] } } },
    { entityId: "e-1", entityKind: "device", extensions: { s: 1, a: [1, { q: 2 }] } },
    { planId: "p-1", results: [{ id: "r1", score: 0.5 }, { id: "r2", score: 0.25 }] },
    [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY],
    { n: Number.NaN, i: Number.POSITIVE_INFINITY },
  ];
  // Objetos generados con claves en orden inverso, para forzar canonicalización.
  let seed = 7;
  const next = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let i = 0; i < 40; i += 1) {
    const keys = ["alpha", "beta", "gamma", "delta", "epsilon"].slice(0, 2 + (i % 4)).reverse();
    const obj: Record<string, unknown> = {};
    for (const key of keys) {
      const r = next();
      obj[key] = r < 0.25 ? Math.round(r * 1000) : r < 0.5 ? `v${i}` : r < 0.75 ? [i, key] : { i };
    }
    values.push(obj);
  }
  return values;
}

const CASES = corpus();

describe("paridad de serialización canónica (M-1)", () => {
  it("produce exactamente el mismo JSON canónico en ambos paquetes", () => {
    for (const value of CASES) {
      expect(hubStableStringify(value)).toBe(engineStableStringify(value));
    }
  });

  it("produce exactamente la misma huella FNV-1a en ambos paquetes", () => {
    for (const value of CASES) {
      // hub.fingerprint recibe el valor; engine.fingerprint recibe el string ya
      // canonicalizado. Ambas rutas deben coincidir bit a bit.
      expect(hubFingerprint(value)).toBe(engineFingerprint(hubStableStringify(value)));
      expect(hubFingerprint(value)).toBe(engineFingerprint(engineStableStringify(value)));
    }
  });

  it("es independiente del orden de inserción de claves en ambos paquetes", () => {
    const a = { one: 1, two: { x: 1, y: 2 }, three: [1, 2] };
    const b = { three: [1, 2], two: { y: 2, x: 1 }, one: 1 };
    expect(hubStableStringify(a)).toBe(hubStableStringify(b));
    expect(engineStableStringify(a)).toBe(engineStableStringify(b));
    expect(hubFingerprint(a)).toBe(hubFingerprint(b));
  });

  it("normaliza igual los números no finitos", () => {
    expect(hubStableStringify({ n: Number.NaN })).toBe('{"n":null}');
    expect(engineStableStringify({ n: Number.NaN })).toBe('{"n":null}');
    expect(hubStableStringify([Number.POSITIVE_INFINITY])).toBe("[null]");
    expect(engineStableStringify([Number.POSITIVE_INFINITY])).toBe("[null]");
  });

  it("omite igual las propiedades undefined", () => {
    expect(hubStableStringify({ a: undefined, b: 1 })).toBe('{"b":1}');
    expect(engineStableStringify({ a: undefined, b: 1 })).toBe('{"b":1}');
  });

  // ---------------------------------------------------------------------------
  // Divergencias CONOCIDAS Y ACEPTADAS. Se fijan aquí para que un cambio futuro
  // en cualquiera de las dos copias sea visible en revisión (no son bugs: son
  // consecuencias de los tipos de retorno declarados en cada paquete).
  // ---------------------------------------------------------------------------
  it("fija la divergencia documentada con `undefined` en la raíz", () => {
    // hub-trust canonicaliza a JsonValue, por lo que `undefined` -> null.
    expect(hubCanonicalize(undefined)).toBeNull();
    // recommendation-engine canonicaliza a unknown y lo deja pasar.
    expect(engineCanonicalize(undefined)).toBeUndefined();
  });

  it("fija la divergencia documentada de la firma de `fingerprint`", () => {
    // hub-trust: fingerprint(valor) -> canonicaliza y hashea.
    // engine:    fingerprint(string) -> hashea el string tal cual.
    expect(hubFingerprint("abc")).toBe(engineFingerprint('"abc"'));
    expect(hubFingerprint("abc")).not.toBe(engineFingerprint("abc"));
  });
});
