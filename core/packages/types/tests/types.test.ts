import { describe, expect, it } from "vitest";
import type {
  Branded,
  CoreError,
  DeepReadonly,
  ISODateString,
  Result,
  Timestamp,
  UUID,
} from "../src/index.js";

// Verificaciones a nivel de tipos: si el fichero compila, el contrato se cumple.
describe("@pelayo2010/types", () => {
  it("marca nominalmente los primitivos estructurales", () => {
    const id = "6f1c0b2e-0000-4000-8000-000000000000" as UUID;
    const at = 1_769_500_000_000 as Timestamp;
    const iso = "2026-07-27T10:15:00.000Z" as ISODateString;
    expect(typeof id).toBe("string");
    expect(typeof at).toBe("number");
    expect(typeof iso).toBe("string");
  });

  it("modela CoreError como estructura serializable", () => {
    const error: CoreError = { code: "core/unknown", message: "fallo" };
    expect(JSON.parse(JSON.stringify(error))).toEqual(error);
  });

  it("discrimina Result por la propiedad ok", () => {
    const okResult: Result<number> = { ok: true, value: 1 };
    const errResult: Result<number> = {
      ok: false,
      error: { code: "core/unknown", message: "fallo" },
    };
    expect(okResult.ok ? okResult.value : null).toBe(1);
    expect(errResult.ok ? null : errResult.error.code).toBe("core/unknown");
  });

  it("expone utilidades de tipo puras", () => {
    type Frozen = DeepReadonly<{ a: { b: number } }>;
    const frozen: Frozen = { a: { b: 2 } };
    type Tagged = Branded<string, "Tag">;
    const tagged = "x" as Tagged;
    expect(frozen.a.b).toBe(2);
    expect(tagged).toBe("x");
  });
});
