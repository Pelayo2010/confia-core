// Tests del propio inventario de evidencia (scripts/api-coverage.mjs + lib/api-evidence.mjs).
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
// @ts-expect-error — módulo .mjs sin tipos
import { analyzeFile } from "../scripts/lib/api-evidence.mjs";
// @ts-expect-error — módulo .mjs sin tipos
import { buildReport, checkInvariants, readVitestInclude, findTestFiles } from "../scripts/api-coverage.mjs";

const MOD = "@pelayo2010/demo";
const isPublic = (s: string) => s === MOD;
const level = (src: string, sym: string, file = "x.test.ts") =>
  (analyzeFile(src, file, new Set([sym]), isPublic).get(sym)?.level ?? "none") as string;

describe("analyzeFile — niveles de evidencia", () => {
  it("1. referencia solo en comentario → textual-reference", () => {
    expect(level(`// usa makeThing aquí\nit("a", () => {});`, "makeThing")).toBe("textual-reference");
  });
  it("2. referencia solo en cadena → textual-reference", () => {
    expect(level(`it("makeThing funciona", () => { expect("makeThing").toBeTruthy(); });`, "makeThing")).toBe("textual-reference");
  });
  it("3. import sin uso → imported", () => {
    expect(level(`import { makeThing } from "${MOD}";\nit("a", () => {});`, "makeThing")).toBe("imported");
  });
  it("4. import con alias e invocación sin assertion → invoked", () => {
    expect(level(`import { makeThing as mk } from "${MOD}";\nit("a", () => { mk(1); });`, "makeThing")).toBe("invoked");
  });
  it("5. invocación con assertion sobre su resultado → asserted", () => {
    const src = `import { makeThing } from "${MOD}";\nit("a", () => { const r = makeThing(1); expect(r.ok).toBe(true); });`;
    expect(level(src, "makeThing")).toBe("asserted");
  });
  it("6. llamada y expect independientes en el mismo archivo no cuentan como asserted", () => {
    const src = `import { makeThing } from "${MOD}";\nit("a", () => { makeThing(1); });\nit("b", () => { const x = 2; expect(x).toBe(2); });`;
    expect(level(src, "makeThing")).toBe("invoked");
  });
  it("7. clase instanciada y verificada → asserted; solo instanciada → invoked", () => {
    expect(level(`import { Box } from "${MOD}";\nit("a", () => { new Box(); });`, "Box")).toBe("invoked");
    expect(level(`import { Box } from "${MOD}";\nit("a", () => { const b = new Box(); expect(b.size()).toBe(0); });`, "Box")).toBe("asserted");
  });
  it("8. símbolo con $ se escapa correctamente", () => {
    expect(level(`// $make$ citado`, "$make$")).toBe("textual-reference");
    expect(level(`// xmake`, "$make$")).toBe("none");
    expect(level(`import { $make$ } from "${MOD}";\nit("a", () => { expect($make$()).toBe(1); });`, "$make$")).toBe("asserted");
  });
  it("11. evidencia en tests deshabilitados no acredita nivel", () => {
    const src = `import { makeThing } from "${MOD}";\nit.skip("a", () => { expect(makeThing()).toBe(1); });\ndescribe.skip("s", () => { it("b", () => { expect(makeThing()).toBe(1); }); });`;
    const ev = analyzeFile(src, "x.test.ts", new Set(["makeThing"]), isPublic).get("makeThing");
    expect(ev.level).toBe("imported");
    expect(ev.disabledLevel).toBe("asserted");
  });
  it("12. símbolo solo en un mock (no ejecutado) → textual-reference", () => {
    const src = `import { vi } from "vitest";\nvi.mock("${MOD}", () => ({ makeThing: vi.fn() }));\nit("a", () => {});`;
    expect(level(src, "makeThing")).toBe("textual-reference");
  });
  it("un import de tipo no cuenta como import de valor", () => {
    expect(level(`import type { makeThing } from "${MOD}";`, "makeThing")).toBe("textual-reference");
  });
  it("un import desde otro módulo no cuenta", () => {
    expect(level(`import { makeThing } from "./local";\nit("a", () => { expect(makeThing()).toBe(1); });`, "makeThing")).toBe("textual-reference");
  });
});

describe("api-coverage — recorrido y totales", () => {
  let dir: string;
  beforeAll(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "apicov-"));
    const t = path.join(dir, "packages/demo/tests");
    fs.mkdirSync(path.join(t, "nested/deep"), { recursive: true });
    fs.mkdirSync(path.join(t, "__fixtures__"), { recursive: true });
    const use = (s: string) => `import { ${s} } from "${MOD}";\nit("a", () => { expect(${s}()).toBe(1); });\n`;
    fs.writeFileSync(path.join(t, "nested/deep/a.test.ts"), use("alpha"));
    fs.writeFileSync(path.join(t, "b.test.tsx"), use("beta"));
    fs.writeFileSync(path.join(t, "c.test.mjs"), use("gamma"));
    fs.writeFileSync(path.join(t, "__fixtures__/d.test.ts"), use("delta"));
  });
  afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

  const snapshot = { packages: { demo: { alpha: "function", beta: "function", gamma: "function", delta: "function", Shape: "interface" } } };
  const include = readVitestInclude(`include: ["packages/*/tests/**/*.test.ts"]`);

  it("9. recorre subdirectorios y excluye fixtures", () => {
    const files = findTestFiles(path.join(dir, "packages/demo/tests")).map((f: string) => path.relative(dir, f));
    expect(files).toContain(path.join("packages/demo/tests/nested/deep/a.test.ts"));
    expect(files.some((f: string) => f.includes("__fixtures__"))).toBe(false);
  });
  it("10. inventaría otras extensiones pero solo acredita las ejecutables por vitest", () => {
    const r = buildReport({ coreRoot: dir, snapshot, includeRegexps: include });
    const p = r.packages.demo;
    expect(p.symbols.alpha.level).toBe("asserted");
    expect(p.symbols.beta.level).toBe("none");
    expect(p.symbols.gamma.level).toBe("none");
    expect(p.testFiles).toEqual(
      expect.arrayContaining([
        { file: "packages/demo/tests/b.test.tsx", executable: false },
        { file: "packages/demo/tests/nested/deep/a.test.ts", executable: true },
      ]),
    );
  });
  it("totales cuadran y los alias obsoletos se derivan de los nuevos campos", () => {
    const r = buildReport({ coreRoot: dir, snapshot, includeRegexps: include });
    expect(checkInvariants(r, snapshot)).toEqual([]);
    expect(r.totals).toMatchObject({ symbols: 5, runtime: 4, typeOnly: 1, referencedInTests: 1, unreferenced: 3 });
    expect(r.totals.runtimeTested).toBe(r.totals.referencedInTests);
    expect(r.totals.runtimeCoveragePct).toBe(r.totals.testReferencePct);
  });
  it("detecta un informe cuyos totales no cuadran con el snapshot", () => {
    const r = buildReport({ coreRoot: dir, snapshot, includeRegexps: include });
    r.totals.symbols = 999;
    expect(checkInvariants(r, snapshot).length).toBeGreaterThan(0);
  });
});
