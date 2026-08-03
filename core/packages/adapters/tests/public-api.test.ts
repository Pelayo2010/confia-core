import { describe, it, expect } from "vitest";
import {
  createReadableConfig,
  recordValidator,
  resolveConfigSnapshot,
  toVisionDetectionResult,
} from "@pelayo2010/adapters";
import type { ConfigKey, ConfigSchema, ConfigSnapshot, ConfigSource } from "@pelayo2010/config";

function key(k: string): ConfigKey {
  return k as ConfigKey;
}

describe("@pelayo2010/adapters — public API", () => {
  describe("recordValidator", () => {
    it("acepta un objeto plano y lo devuelve tal cual", () => {
      const v = recordValidator();
      const result = v({ a: 1, b: "x" });
      expect(result.ok).toBe(true);
      if (result.ok) expect(result.value).toEqual({ a: 1, b: "x" });
    });

    it("rechaza arrays", () => {
      const v = recordValidator();
      const result = v([1, 2, 3]);
      expect(result.ok).toBe(false);
    });

    it("rechaza null y valores primitivos", () => {
      const v = recordValidator();
      expect(v(null).ok).toBe(false);
      expect(v("hola").ok).toBe(false);
      expect(v(42).ok).toBe(false);
    });

    it("incluye la ruta en el error", () => {
      const v = recordValidator();
      const result = v(null, "$.config");
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.message).toContain("$.config");
      }
    });
  });

  describe("resolveConfigSnapshot", () => {
    function schemaOf(entries: Record<string, { type: "string" | "number" | "boolean"; required?: boolean; default?: unknown }>): ConfigSchema {
      const map = new Map();
      for (const [k, def] of Object.entries(entries)) {
        map.set(key(k), { key: key(k), ...def });
      }
      return { keys: map };
    }

    function source(name: string, data: Record<string, unknown>): ConfigSource {
      return { name: name as any, load: () => data };
    }

    it("resuelve valores presentes en las fuentes", () => {
      const schema = schemaOf({ "app.name": { type: "string", required: true } });
      const result = resolveConfigSnapshot(schema, [source("s1", { "app.name": "confia" })]);
      expect(result.ok).toBe(true);
      if (result.ok) expect(result.value.values["app.name" as ConfigKey]).toBe("confia");
    });

    it("aplica el valor por defecto cuando la clave no está presente", () => {
      const schema = schemaOf({ "app.retries": { type: "number", default: 3 } });
      const result = resolveConfigSnapshot(schema, []);
      expect(result.ok).toBe(true);
      if (result.ok) expect(result.value.values["app.retries" as ConfigKey]).toBe(3);
    });

    it("falla si falta una clave requerida sin default", () => {
      const schema = schemaOf({ "app.name": { type: "string", required: true } });
      const result = resolveConfigSnapshot(schema, []);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe("CONFIG_NOT_FOUND");
    });

    it("falla si el valor no coincide con el tipo declarado", () => {
      const schema = schemaOf({ "app.retries": { type: "number", required: true } });
      const result = resolveConfigSnapshot(schema, [source("s1", { "app.retries": "no-numero" })]);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe("CONFIG_VALIDATION");
    });

    it("la última fuente gana en caso de conflicto", () => {
      const schema = schemaOf({ "app.name": { type: "string", required: true } });
      const result = resolveConfigSnapshot(schema, [
        source("s1", { "app.name": "primero" }),
        source("s2", { "app.name": "segundo" }),
      ]);
      expect(result.ok).toBe(true);
      if (result.ok) expect(result.value.values["app.name" as ConfigKey]).toBe("segundo");
    });

    it("coacciona cadenas cuando coerceStrings está activo", () => {
      const schema = schemaOf({ "app.enabled": { type: "boolean", required: true } });
      const result = resolveConfigSnapshot(
        schema,
        [source("env", { "app.enabled": "true" })],
        { coerceStrings: true },
      );
      expect(result.ok).toBe(true);
      if (result.ok) expect(result.value.values["app.enabled" as ConfigKey]).toBe(true);
    });
  });

  describe("createReadableConfig", () => {
    const snapshot: ConfigSnapshot = {
      values: Object.freeze({ "app.name": "confia" }) as any,
      frozen: true,
      sources: Object.freeze(["s1"]),
    };

    it("get() devuelve ok cuando la clave existe", () => {
      const config = createReadableConfig(snapshot);
      const result = config.get(key("app.name"));
      expect(result.ok).toBe(true);
      if (result.ok) expect(result.value).toBe("confia");
    });

    it("get() devuelve err cuando la clave no existe", () => {
      const config = createReadableConfig(snapshot);
      const result = config.get(key("app.missing"));
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe("CONFIG_NOT_FOUND");
    });

    it("has() refleja la presencia de la clave", () => {
      const config = createReadableConfig(snapshot);
      expect(config.has(key("app.name"))).toBe(true);
      expect(config.has(key("app.missing"))).toBe(false);
    });

    it("getOptional() devuelve undefined si falta la clave", () => {
      const config = createReadableConfig(snapshot);
      expect(config.getOptional(key("app.name"))).toBe("confia");
      expect(config.getOptional(key("app.missing"))).toBeUndefined();
    });

    it("snapshot() devuelve el snapshot original", () => {
      const config = createReadableConfig(snapshot);
      expect(config.snapshot()).toBe(snapshot);
    });
  });

  describe("toVisionDetectionResult", () => {
    it("normaliza landmarks válidos", () => {
      const raw = { landmarks: [[{ x: 0.1, y: 0.2, z: 0.3, visibility: 0.9 }]] };
      const result = toVisionDetectionResult(raw);
      expect(result).not.toBeNull();
      expect(result?.landmarks).toEqual([[{ x: 0.1, y: 0.2, z: 0.3, visibility: 0.9 }]]);
    });

    it("incluye worldLandmarks cuando están presentes", () => {
      const raw = {
        landmarks: [[{ x: 0, y: 0 }]],
        worldLandmarks: [[{ x: 1, y: 1 }]],
      };
      const result = toVisionDetectionResult(raw);
      expect(result?.worldLandmarks).toEqual([[{ x: 1, y: 1 }]]);
    });

    it("devuelve null si landmarks no es un array válido", () => {
      expect(toVisionDetectionResult({ landmarks: "no-array" })).toBeNull();
    });

    it("devuelve null si un landmark carece de x/y numéricos", () => {
      expect(toVisionDetectionResult({ landmarks: [[{ x: "no-numero", y: 0 }]] })).toBeNull();
    });

    it("devuelve null para entradas no-objeto", () => {
      expect(toVisionDetectionResult(null)).toBeNull();
      expect(toVisionDetectionResult("string")).toBeNull();
      expect(toVisionDetectionResult(42)).toBeNull();
    });
  });
});
