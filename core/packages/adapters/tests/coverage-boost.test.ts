import { describe, it, expect, vi } from "vitest";
import {
  createStoragePortAdapter,
  createRealtimePortAdapter,
  createVisionPortAdapter,
  createTransportDeliveryPort,
  createRecordingLogPort,
  instrumentEventHandler,
} from "@pelayo2010/adapters";

describe("client-storage-adapter", () => {
  const ref = { bucket: "b1", path: "p1" };

  describe("upload", () => {
    it("ok en subida exitosa", async () => {
      const client = { from: () => ({ upload: vi.fn().mockResolvedValue({}) }) };
      const adapter = createStoragePortAdapter(client as any);
      const res = await adapter.upload(ref as any, "body" as any);
      expect(res.ok).toBe(true);
    });

    it("err cuando el proveedor devuelve error", async () => {
      const client = { from: () => ({ upload: vi.fn().mockResolvedValue({ error: "boom" }) }) };
      const adapter = createStoragePortAdapter(client as any);
      const res = await adapter.upload(ref as any, "body" as any);
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.error.code).toBe("storage/provider-unavailable");
    });

    it("err cuando upload lanza", async () => {
      const client = { from: () => ({ upload: vi.fn().mockRejectedValue(new Error("boom")) }) };
      const adapter = createStoragePortAdapter(client as any);
      const res = await adapter.upload(ref as any, "body" as any);
      expect(res.ok).toBe(false);
    });
  });

  describe("getUrl", () => {
    it("devuelve url pública cuando no hay expiresInSeconds", async () => {
      const client = {
        from: () => ({ getPublicUrl: () => ({ data: { publicUrl: "http://x" } }) }),
      };
      const adapter = createStoragePortAdapter(client as any);
      const res = await adapter.getUrl(ref as any);
      expect(res.ok).toBe(true);
      if (res.ok) expect(res.value.url).toBe("http://x");
    });

    it("err cuando la url pública está vacía", async () => {
      const client = { from: () => ({ getPublicUrl: () => ({ data: { publicUrl: "" } }) }) };
      const adapter = createStoragePortAdapter(client as any);
      const res = await adapter.getUrl(ref as any);
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.error.code).toBe("storage/object-not-found");
    });

    it("devuelve url firmada cuando hay expiresInSeconds", async () => {
      const client = {
        from: () => ({
          createSignedUrl: vi.fn().mockResolvedValue({ data: { signedUrl: "http://signed" } }),
        }),
      };
      const adapter = createStoragePortAdapter(client as any);
      const res = await adapter.getUrl(ref as any, 60);
      expect(res.ok).toBe(true);
      if (res.ok) expect(res.value.url).toBe("http://signed");
    });

    it("err cuando createSignedUrl devuelve error", async () => {
      const client = {
        from: () => ({
          createSignedUrl: vi.fn().mockResolvedValue({ error: "denied" }),
        }),
      };
      const adapter = createStoragePortAdapter(client as any);
      const res = await adapter.getUrl(ref as any, 60);
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.error.code).toBe("storage/access-denied");
    });

    it("err cuando la url firmada está vacía", async () => {
      const client = {
        from: () => ({ createSignedUrl: vi.fn().mockResolvedValue({ data: {} }) }),
      };
      const adapter = createStoragePortAdapter(client as any);
      const res = await adapter.getUrl(ref as any, 60);
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.error.code).toBe("storage/object-not-found");
    });

    it("err cuando getUrl lanza", async () => {
      const client = {
        from: () => ({
          getPublicUrl: () => {
            throw new Error("boom");
          },
        }),
      };
      const adapter = createStoragePortAdapter(client as any);
      const res = await adapter.getUrl(ref as any);
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.error.code).toBe("storage/provider-unavailable");
    });
  });

  describe("removeMany", () => {
    it("ok vacío cuando no hay refs", async () => {
      const client = { from: () => ({}) };
      const adapter = createStoragePortAdapter(client as any);
      const res = await adapter.removeMany([]);
      expect(res.ok).toBe(true);
      if (res.ok) expect(res.value).toEqual([]);
    });

    it("err si los refs pertenecen a distintos buckets", async () => {
      const client = { from: () => ({}) };
      const adapter = createStoragePortAdapter(client as any);
      const res = await adapter.removeMany([
        { bucket: "a", path: "1" },
        { bucket: "b", path: "2" },
      ] as any);
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.error.code).toBe("storage/bucket-not-found");
    });

    it("ok cuando remove tiene éxito", async () => {
      const client = { from: () => ({ remove: vi.fn().mockResolvedValue({}) }) };
      const adapter = createStoragePortAdapter(client as any);
      const res = await adapter.removeMany([ref as any]);
      expect(res.ok).toBe(true);
    });

    it("err cuando remove devuelve error", async () => {
      const client = { from: () => ({ remove: vi.fn().mockResolvedValue({ error: "boom" }) }) };
      const adapter = createStoragePortAdapter(client as any);
      const res = await adapter.removeMany([ref as any]);
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.error.code).toBe("storage/provider-unavailable");
    });

    it("err cuando remove lanza", async () => {
      const client = { from: () => ({ remove: vi.fn().mockRejectedValue(new Error("boom")) }) };
      const adapter = createStoragePortAdapter(client as any);
      const res = await adapter.removeMany([ref as any]);
      expect(res.ok).toBe(false);
    });
  });
});

describe("client-realtime-adapter", () => {
  it("err si no hay suscripciones", async () => {
    const client = { channel: vi.fn() };
    const adapter = createRealtimePortAdapter(client as any);
    const res = await adapter.subscribeChannel("chan" as any, [], vi.fn());
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe("realtime/subscription-rejected");
  });

  it("suscribe y despacha cambios con valores por defecto", async () => {
    const listeners: ((payload: unknown) => void)[] = [];
    const handle = {
      on: vi.fn((_event, _filter, listener) => {
        listeners.push(listener);
        return handle;
      }),
      subscribe: vi.fn(() => handle),
      unsubscribe: vi.fn(),
    };
    const client = { channel: vi.fn(() => handle) };
    const adapter = createRealtimePortAdapter(client as any);
    const onChange = vi.fn();
    const res = await adapter.subscribeChannel(
      "chan" as any,
      [{ table: "t1" } as any],
      onChange,
    );
    expect(res.ok).toBe(true);
    listeners[0]?.({ payload: 1 });
    expect(onChange).toHaveBeenCalledWith({ payload: 1 });
    if (res.ok) {
      res.value.unsubscribe();
      expect(handle.unsubscribe).toHaveBeenCalled();
    }
  });

  it("respeta filtros explícitos de la suscripción", async () => {
    const handle = {
      on: vi.fn(() => handle),
      subscribe: vi.fn(() => handle),
      unsubscribe: vi.fn(),
    };
    const client = { channel: vi.fn(() => handle) };
    const adapter = createRealtimePortAdapter(client as any);
    await adapter.subscribeChannel(
      "chan" as any,
      [{ table: "t1", event: "INSERT", schema: "custom", filter: "id=eq.1" } as any],
      vi.fn(),
    );
    expect(handle.on).toHaveBeenCalledWith(
      "postgres_changes",
      { event: "INSERT", schema: "custom", table: "t1", filter: "id=eq.1" },
      expect.any(Function),
    );
  });

  it("tolera que unsubscribe async falle", async () => {
    const handle = {
      on: vi.fn(() => handle),
      subscribe: vi.fn(() => handle),
      unsubscribe: vi.fn().mockRejectedValue(new Error("boom")),
    };
    const client = { channel: vi.fn(() => handle) };
    const adapter = createRealtimePortAdapter(client as any);
    const res = await adapter.subscribeChannel("chan" as any, [{ table: "t1" } as any], vi.fn());
    if (res.ok) {
      res.value.unsubscribe();
      await new Promise((r) => setTimeout(r, 0));
    }
    expect(handle.unsubscribe).toHaveBeenCalled();
  });

  it("err cuando channel() lanza", async () => {
    const client = {
      channel: vi.fn(() => {
        throw new Error("boom");
      }),
    };
    const adapter = createRealtimePortAdapter(client as any);
    const res = await adapter.subscribeChannel("chan" as any, [{ table: "t1" } as any], vi.fn());
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe("realtime/provider-unavailable");
  });
});

describe("delivery-adapters", () => {
  it("deliver devuelve emitted false cuando deshabilitado", async () => {
    const transport = { send: vi.fn() };
    const port = createTransportDeliveryPort({ channel: "push", transport: transport as any, enabled: false });
    const res = await port.deliver({} as any);
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.value.emitted).toBe(false);
    expect(transport.send).not.toHaveBeenCalled();
  });

  it("deliver devuelve emitted false cuando send devuelve false", async () => {
    const transport = { send: vi.fn().mockResolvedValue(false) };
    const port = createTransportDeliveryPort({ channel: "push", transport: transport as any });
    const res = await port.deliver({} as any);
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.value.emitted).toBe(false);
  });

  it("deliver captura excepciones del transporte", async () => {
    const transport = { send: vi.fn().mockRejectedValue(new Error("boom")) };
    const port = createTransportDeliveryPort({ channel: "push", transport: transport as any });
    const res = await port.deliver({} as any);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe("notifications/delivery-failed");
  });

  it("no expone cancel si el transporte no lo define", () => {
    const transport = { send: vi.fn() };
    const port = createTransportDeliveryPort({ channel: "push", transport: transport as any });
    expect(port.cancel).toBeUndefined();
  });

  it("cancel delega en el transporte", async () => {
    const transport = { send: vi.fn(), cancel: vi.fn().mockResolvedValue(undefined) };
    const port = createTransportDeliveryPort({ channel: "push", transport: transport as any });
    const res = await port.cancel?.({} as any);
    expect(res?.ok).toBe(true);
    expect(transport.cancel).toHaveBeenCalled();
  });

  it("cancel captura excepciones", async () => {
    const transport = { send: vi.fn(), cancel: vi.fn().mockRejectedValue(new Error("boom")) };
    const port = createTransportDeliveryPort({ channel: "push", transport: transport as any });
    const res = await port.cancel?.({} as any);
    expect(res?.ok).toBe(false);
  });

  it("createRecordingLogPort captura excepciones del recorder", async () => {
    const recorder = vi.fn().mockRejectedValue(new Error("boom"));
    const port = createRecordingLogPort(recorder);
    const res = await port.record({} as any, ["push"] as any);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe("notifications/log-failed");
  });
});

describe("detector-vision-adapter", () => {
  it("init llama a initialize si existe", async () => {
    const detector = { initialize: vi.fn().mockResolvedValue(undefined), detectForVideo: vi.fn() };
    const adapter = createVisionPortAdapter(detector as any);
    const res = await adapter.init();
    expect(res.ok).toBe(true);
    expect(detector.initialize).toHaveBeenCalled();
  });

  it("init ok cuando no hay initialize", async () => {
    const detector = { detectForVideo: vi.fn() };
    const adapter = createVisionPortAdapter(detector as any);
    const res = await adapter.init();
    expect(res.ok).toBe(true);
  });

  it("init err cuando initialize lanza", async () => {
    const detector = {
      initialize: vi.fn().mockRejectedValue(new Error("boom")),
      detectForVideo: vi.fn(),
    };
    const adapter = createVisionPortAdapter(detector as any);
    const res = await adapter.init();
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.code).toBe("ADAPTER_FAILED");
  });

  it("detectForVideo devuelve null si la salida no es válida", async () => {
    const detector = { detectForVideo: vi.fn().mockReturnValue(null) };
    const adapter = createVisionPortAdapter(detector as any);
    const res = await adapter.detectForVideo({} as any, 0);
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.value).toBeNull();
  });

  it("detectForVideo err cuando lanza", async () => {
    const detector = {
      detectForVideo: vi.fn(() => {
        throw new Error("boom");
      }),
    };
    const adapter = createVisionPortAdapter(detector as any);
    const res = await adapter.detectForVideo({} as any, 0);
    expect(res.ok).toBe(false);
  });

  it("dispose llama a close si existe", async () => {
    const detector = { detectForVideo: vi.fn(), close: vi.fn().mockResolvedValue(undefined) };
    const adapter = createVisionPortAdapter(detector as any);
    const res = await adapter.dispose();
    expect(res.ok).toBe(true);
    expect(detector.close).toHaveBeenCalled();
  });

  it("dispose ok cuando no hay close", async () => {
    const detector = { detectForVideo: vi.fn() };
    const adapter = createVisionPortAdapter(detector as any);
    const res = await adapter.dispose();
    expect(res.ok).toBe(true);
  });

  it("dispose err cuando close lanza", async () => {
    const detector = {
      detectForVideo: vi.fn(),
      close: vi.fn().mockRejectedValue(new Error("boom")),
    };
    const adapter = createVisionPortAdapter(detector as any);
    const res = await adapter.dispose();
    expect(res.ok).toBe(false);
  });
});

describe("event-bus instrumentation", () => {
  it("registra fallos síncronos", () => {
    const metrics = { histogram: vi.fn(), counter: vi.fn() };
    const logger = { error: vi.fn() };
    const handler = instrumentEventHandler(
      () => {
        throw new Error("boom");
      },
      { metrics: metrics as any, logger: logger as any, name: "h1" },
    );
    handler({ topic: "t", id: "1" } as any);
    expect(metrics.counter).toHaveBeenCalledWith("event_handler_errors_total", 1, {
      handler: "h1",
      topic: "t",
    });
    expect(logger.error).toHaveBeenCalled();
    expect(metrics.histogram).toHaveBeenCalled();
  });

  it("registra fallos asíncronos", async () => {
    const metrics = { histogram: vi.fn(), counter: vi.fn() };
    const logger = { error: vi.fn() };
    const handler = instrumentEventHandler(
      async () => {
        throw new Error("boom-async");
      },
      { metrics: metrics as any, logger: logger as any },
    );
    await handler({ topic: "t", id: "1" } as any);
    expect(metrics.counter).toHaveBeenCalled();
    expect(logger.error).toHaveBeenCalled();
  });

  it("funciona sin metrics ni logger inyectados", async () => {
    const handler = instrumentEventHandler(async () => {});
    await expect(handler({ topic: "t", id: "1" } as any)).resolves.toBeUndefined();
  });

  it("usa el reloj por defecto y nombre por defecto", () => {
    const handler = instrumentEventHandler(() => undefined);
    expect(handler({ topic: "t", id: "1" } as any)).toBeUndefined();
  });
});
