import { describe, it, expect, vi } from "vitest";
import {
  stringValidator,
  numberValidator,
  booleanValidator,
  enumValidator,
  arrayValidator,
  objectValidator,
  optional,
  parseConfigKey,
  createRecordConfigSource,
  createWhitelistConfigSource,
  createEnvConfigSource,
  createConsoleLogSink,
  createConsoleMetricLineSink,
  createPrometheusScrapeHandler,
  instrumentEventHandler,
  createStoragePortAdapter,
  createRealtimePortAdapter,
  createVisionPortAdapter,
  createTransportDeliveryPort,
  createRecordingLogPort
} from "@pelayo2010/adapters";

describe("adapters", () => {
  describe("validators", () => {
    it("valida strings", () => {
      const v = stringValidator();
      expect(v("hola").ok).toBe(true);
      expect(v("").ok).toBe(false);
      expect(v(123).ok).toBe(false);
      expect(stringValidator({ allowEmpty: true })("").ok).toBe(true);
    });

    it("valida números", () => {
      const v = numberValidator();
      expect(v(123).ok).toBe(true);
      expect(v(NaN).ok).toBe(false);
      expect(v(Infinity).ok).toBe(false);
      expect(v("123").ok).toBe(false);
    });

    it("valida booleanos", () => {
      const v = booleanValidator();
      expect(v(true).ok).toBe(true);
      expect(v(false).ok).toBe(true);
      expect(v("true").ok).toBe(false);
    });

    it("valida enums", () => {
      const v = enumValidator(["a", "b"] as const);
      expect(v("a").ok).toBe(true);
      expect(v("c").ok).toBe(false);
    });

    it("valida arrays", () => {
      const v = arrayValidator(numberValidator());
      expect(v([1, 2, 3]).ok).toBe(true);
      const res = v([1, "2"]);
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.error.message).toContain("1");
      }
    });

    it("valida objetos", () => {
      const v = objectValidator({
        name: stringValidator(),
        age: optional(numberValidator()),
      } as any);
      expect(v({ name: "Pelayo", age: 30 }).ok).toBe(true);
      expect(v({ name: "Pelayo" }).ok).toBe(true);
      expect(v({ name: "" }).ok).toBe(false);
    });
  });

  describe("config", () => {
    it("parseConfigKey valida el patrón", () => {
      expect(parseConfigKey("app.version").ok).toBe(true);
      expect(parseConfigKey("app--version").ok).toBe(false);
      expect(parseConfigKey("").ok).toBe(false);
    });

    it("createRecordConfigSource carga datos estáticos", () => {
      const source = createRecordConfigSource("test", { a: 1 });
      expect(source.load()).toEqual({ a: 1 });
    });

    it("createWhitelistConfigSource filtra claves", () => {
      const source = createWhitelistConfigSource("test", { a: 1, b: 2 }, ["a"]);
      expect(source.load()).toEqual({ a: 1 });
    });

    it("createEnvConfigSource mapea variables de entorno", () => {
      const source = createEnvConfigSource("env", {
        APP_DB__HOST: "localhost",
        APP_PORT_NUM: "3000",
        OTHER: "ignore"
      }, "APP_");
      const data = source.load();
      expect(data["db.host"]).toBe("localhost");
      expect(data["port-num"]).toBe("3000");
    });
  });

  describe("observability & metrics", () => {
    it("createConsoleLogSink llama a consola", () => {
      const mockConsole = { info: vi.fn() };
      const sink = createConsoleLogSink({ console: mockConsole as any });
      sink("info", "test", { foo: "bar" });
      expect(mockConsole.info).toHaveBeenCalled();
    });

    it("createConsoleMetricLineSink llama a consola", () => {
      const mockConsole = { debug: vi.fn() };
      const sink = createConsoleMetricLineSink(mockConsole as any);
      sink("line", { kind: "counter", name: "hits", value: 1 });
      expect(mockConsole.debug).toHaveBeenCalledWith("line", expect.any(Object));
    });

    it("createPrometheusScrapeHandler genera texto de scrape", async () => {
      const exporter = { scrape: () => "metrics" };
      const handler = createPrometheusScrapeHandler(exporter as any);
      const res = handler();
      expect(res.status).toBe(200);
      expect(res.body).toBe("metrics");
    });
  });

  describe("instrumentation", () => {
    it("instrumentEventHandler mide ejecución", async () => {
      const metrics = { histogram: vi.fn(), counter: vi.fn() };
      const handler = instrumentEventHandler(async (ev: any) => {}, { metrics: metrics as any });
      await handler({ topic: "t", id: "1" } as any);
      expect(metrics.histogram).toHaveBeenCalled();
    });
  });

  describe("ports", () => {
    it("createStoragePortAdapter crea el adaptador", () => {
      const client = { from: () => ({ upload: vi.fn() }) };
      const adapter = createStoragePortAdapter(client as any);
      expect(adapter.upload).toBeDefined();
    });

    it("createRealtimePortAdapter crea el adaptador", () => {
      const client = { channel: () => ({}) };
      const adapter = createRealtimePortAdapter(client as any);
      expect(adapter.subscribeChannel).toBeDefined();
    });

    it("createVisionPortAdapter crea el adaptador", () => {
      const client = { detectForVideo: vi.fn() };
      const adapter = createVisionPortAdapter(client as any);
      expect(adapter.detectForVideo).toBeDefined();
    });

    it("createTransportDeliveryPort crea el adaptador", async () => {
      const transport = { send: vi.fn().mockResolvedValue(true) };
      const port = createTransportDeliveryPort({ channel: "push", transport: transport as any });
      const res = await port.deliver({} as any);
      expect(res.ok).toBe(true);
    });

    it("createRecordingLogPort registra en memoria", async () => {
      const recorder = vi.fn();
      const port = createRecordingLogPort(recorder);
      await port.record({} as any, ["push"]);
      expect(recorder).toHaveBeenCalled();
    });
  });
});
