import { describe, expect, it } from "vitest";
import { ConfigStore, ok, staticSource, whitelistSource } from "@pelayo2010/runtime";

const passthroughValidator = (_definition: unknown, value: unknown) => ok(value as never);
const failingValidator = (_definition: unknown, _value: unknown) =>
  ({ ok: false, error: { code: "CONFIG_VALIDATION" as const, message: "invalid value" } }) as never;

const schema = (
  keys: Array<{ key: string; required?: boolean; default?: unknown }>,
) => ({
  keys: new Map(keys.map((k) => [k.key, k as never])),
});

describe("ConfigStore", () => {
  it("later-wins entre múltiples fuentes", () => {
    const store = ConfigStore.build(
      schema([{ key: "a" }]) as never,
      [staticSource("s1" as never, { a: 1 }), staticSource("s2" as never, { a: 2 })],
      passthroughValidator as never,
    );
    expect(store.ok).toBe(true);
    if (store.ok) {
      const value = store.value.get("a" as never);
      expect(value.ok).toBe(true);
      if (value.ok) expect(value.value).toBe(2);
    }
  });

  it("get devuelve CONFIG_NOT_FOUND para claves ausentes", () => {
    const store = ConfigStore.build(schema([]) as never, [], passthroughValidator as never);
    expect(store.ok).toBe(true);
    if (!store.ok) return;
    const missing = store.value.get("ghost" as never);
    expect(missing.ok).toBe(false);
    if (!missing.ok) expect(missing.error.code).toBe("CONFIG_NOT_FOUND");
  });

  it("acumula errores de validación al construir", () => {
    const store = ConfigStore.build(
      schema([{ key: "a" }]) as never,
      [staticSource("s1" as never, { a: "bad" })],
      failingValidator as never,
    );
    expect(store.ok).toBe(false);
    if (!store.ok) {
      expect(store.error.code).toBe("CONFIG_VALIDATION");
      expect(store.error.message).toContain("invalid value");
    }
  });

  it("freeze impide withOverrides", () => {
    const store = ConfigStore.build(
      schema([{ key: "a", default: 1 }]) as never,
      [],
      passthroughValidator as never,
    );
    expect(store.ok).toBe(true);
    if (!store.ok) return;
    expect(store.value.frozen).toBe(false);
    store.value.freeze();
    expect(store.value.frozen).toBe(true);

    const overridden = store.value.withOverrides(
      schema([{ key: "a" }]) as never,
      { a: 2 },
      passthroughValidator as never,
    );
    expect(overridden.ok).toBe(false);
    if (!overridden.ok) expect(overridden.error.code).toBe("CONFIG_FROZEN");
  });

  it("withOverrides deriva un nuevo store preservando el original", () => {
    const store = ConfigStore.build(
      schema([{ key: "a", default: 1 }]) as never,
      [],
      passthroughValidator as never,
    );
    expect(store.ok).toBe(true);
    if (!store.ok) return;
    const derived = store.value.withOverrides(
      schema([{ key: "a" }]) as never,
      { a: 99 },
      passthroughValidator as never,
    );
    expect(derived.ok).toBe(true);
    if (derived.ok) {
      expect(derived.value.get("a" as never)).toEqual({ ok: true, value: 99 });
      expect(derived.value.snapshot().sources).toContain("overrides");
    }
    // original no muta
    expect(store.value.get("a" as never)).toEqual({ ok: true, value: 1 });
  });

  it("withOverrides rechaza claves no declaradas y acumula errores", () => {
    const store = ConfigStore.build(schema([]) as never, [], passthroughValidator as never);
    expect(store.ok).toBe(true);
    if (!store.ok) return;
    const derived = store.value.withOverrides(
      schema([]) as never,
      { unknown: 1 },
      passthroughValidator as never,
    );
    expect(derived.ok).toBe(false);
    if (!derived.ok) expect(derived.error.message).toContain("clave no declarada");
  });

  it("withOverrides propaga errores de validación", () => {
    const store = ConfigStore.build(
      schema([{ key: "a", default: 1 }]) as never,
      [],
      passthroughValidator as never,
    );
    expect(store.ok).toBe(true);
    if (!store.ok) return;
    const derived = store.value.withOverrides(
      schema([{ key: "a" }]) as never,
      { a: "bad" },
      failingValidator as never,
    );
    expect(derived.ok).toBe(false);
  });

  it("snapshot expone valores, frozen y fuentes", () => {
    const store = ConfigStore.build(
      schema([{ key: "a", default: 1 }]) as never,
      [staticSource("s1" as never, {})],
      passthroughValidator as never,
    );
    expect(store.ok).toBe(true);
    if (!store.ok) return;
    const snapshot = store.value.snapshot();
    expect(snapshot.values).toEqual({ a: 1 });
    expect(snapshot.frozen).toBe(false);
    expect(snapshot.sources).toEqual(["s1"]);
  });

  it("falla si falta clave requerida sin default", () => {
    const store = ConfigStore.build(
      schema([{ key: "req", required: true }]) as never,
      [],
      passthroughValidator as never,
    );
    expect(store.ok).toBe(false);
  });

  it("whitelistSource ignora claves ausentes en raw", () => {
    const source = whitelistSource("env" as never, { A: 1 }, [
      { from: "A", to: "app.a" },
      { from: "B", to: "app.b" },
    ]);
    expect(source.load()).toEqual({ "app.a": 1 });
  });
});
