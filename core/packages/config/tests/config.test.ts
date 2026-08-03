import { describe, it, expect, expectTypeOf } from 'vitest';
import * as config from "@pelayo2010/config";

describe('Paquete @pelayo2010/config', () => {
  it('no debería tener exportaciones de runtime', () => {
    expect(Object.keys(config)).toHaveLength(0);
  });

  it('debería tener tipos implementables (ReadableConfig)', () => {
    const values: Record<string, any> = { "api.url": "http://localhost" };

    class FakeConfig implements config.ReadableConfig {
      frozen = true;
      has(key: string) { return key in values; }
      get(key: string) {
        return key in values 
          ? { ok: true as const, value: values[key] }
          : { ok: false as const, error: { code: "NOT_FOUND" as any, message: "Not found" } };
      }
      getOptional(key: string) { return values[key]; }
      snapshot(): config.ConfigSnapshot {
        return { values, frozen: true, sources: ["test"] as any };
      }
    }

    const fake = new FakeConfig();
    expect(fake.get("api.url").ok).toBe(true);
    expect(fake.get("unknown").ok).toBe(false);
  });

  it('debería validar tipos de ConfigValue', () => {
    expectTypeOf<config.ConfigValue>().not.toBeAny();
    // ConfigValue incluye string, number, boolean, null, arrays y objetos de ellos
    const val: config.ConfigValue = { a: 1, b: "2", c: true, d: null, e: [1] };
    expect(val).toBeDefined();
  });
});
