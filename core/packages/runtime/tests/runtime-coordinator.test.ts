import { describe, expect, it, vi } from "vitest";
import { RuntimeCoordinator } from "@pelayo2010/runtime";

type Kind = "legacy" | "kernel";

function makeProvider(
  kind: Kind,
  opts: {
    id?: string;
    startImpl?: () => unknown;
    isAvailable?: () => boolean;
  } = {},
) {
  const stop = vi.fn();
  return {
    id: opts.id ?? kind,
    kind,
    start: opts.startImpl ?? (() => stop),
    isAvailable: opts.isAvailable,
    _stop: stop,
  };
}

describe("RuntimeCoordinator", () => {
  it("start() arranca según la decisión inicial y es idempotente", async () => {
    const kernel = makeProvider("kernel");
    const legacy = makeProvider("legacy");
    const created = RuntimeCoordinator.create({
      kernel: kernel as never,
      legacy: legacy as never,
      selectorOptions: { defaultMode: "Legacy" },
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const coordinator = created.value;

    const first = await coordinator.start();
    expect(first.ok).toBe(true);
    if (first.ok) {
      expect(first.value.started).toContain("legacy");
      expect(first.value.appliedMode).toBe("Legacy");
    }
    expect(coordinator.isRunning()).toBe(true);

    const second = await coordinator.start();
    expect(second.ok).toBe(true);
    if (second.ok) {
      expect(second.value.started).toEqual([]);
      expect(second.value.stopped).toEqual([]);
    }
  });

  it("setMode reintenta slots fallidos y aplica el nuevo modo", async () => {
    let fail = true;
    const kernel = makeProvider("kernel", {
      startImpl: () => {
        if (fail) throw new Error("kernel down");
        return () => undefined;
      },
    });
    const created = RuntimeCoordinator.create({
      kernel: kernel as never,
      selectorOptions: { defaultMode: "Kernel" },
    });
    if (!created.ok) throw new Error("setup failed");
    const coordinator = created.value;

    const started = await coordinator.start();
    expect(started.ok).toBe(true);
    if (started.ok) expect(started.value.initErrors.length).toBeGreaterThan(0);
    expect(coordinator.failureCount()).toBe(1);

    fail = false;
    const retried = await coordinator.setMode("Kernel");
    expect(retried.ok).toBe(true);
    if (retried.ok) {
      expect(retried.value.initErrors).toHaveLength(0);
      expect(retried.value.started).toContain("kernel");
    }
  });

  it("killSwitch degrada a Legacy y clearKillSwitch reconcilia", async () => {
    const kernel = makeProvider("kernel");
    const legacy = makeProvider("legacy");
    const created = RuntimeCoordinator.create({
      kernel: kernel as never,
      legacy: legacy as never,
      selectorOptions: { defaultMode: "Kernel" },
    });
    if (!created.ok) throw new Error("setup failed");
    const coordinator = created.value;
    await coordinator.start();

    const killed = await coordinator.killSwitch("incident");
    expect(killed.ok).toBe(true);
    if (killed.ok) expect(killed.value.appliedMode).toBe("Legacy");
    expect(coordinator.currentMode()).toBe("Legacy");

    const cleared = await coordinator.clearKillSwitch();
    expect(cleared.ok).toBe(true);
    if (cleared.ok) expect(cleared.value.appliedMode).toBe("Kernel");
  });

  it("reconcile re-evalúa sin cambios explícitos", async () => {
    const kernel = makeProvider("kernel");
    const created = RuntimeCoordinator.create({ kernel: kernel as never });
    if (!created.ok) throw new Error("setup failed");
    const coordinator = created.value;
    await coordinator.start();
    const reconciled = await coordinator.reconcile();
    expect(reconciled.ok).toBe(true);
  });

  it("dispose detiene proveedores activos y es idempotente", async () => {
    const kernel = makeProvider("kernel");
    const legacy = makeProvider("legacy");
    const created = RuntimeCoordinator.create({
      kernel: kernel as never,
      legacy: legacy as never,
      selectorOptions: { defaultMode: "Shadow" },
    });
    if (!created.ok) throw new Error("setup failed");
    const coordinator = created.value;
    await coordinator.start();
    await coordinator.dispose();
    expect(coordinator.isDisposed()).toBe(true);
    expect(coordinator.isRunning()).toBe(false);
    expect(coordinator.currentMode()).toBeNull();
    expect(legacy._stop).toHaveBeenCalled();
    expect(kernel._stop).toHaveBeenCalled();

    await coordinator.dispose();
    expect(coordinator.isDisposed()).toBe(true);
  });

  it("las operaciones fallan tras dispose (RUNTIME_DISPOSED)", async () => {
    const kernel = makeProvider("kernel");
    const created = RuntimeCoordinator.create({ kernel: kernel as never });
    if (!created.ok) throw new Error("setup failed");
    const coordinator = created.value;
    await coordinator.dispose();

    for (const op of [
      () => coordinator.start(),
      () => coordinator.setMode("Kernel"),
      () => coordinator.killSwitch("x"),
      () => coordinator.clearKillSwitch(),
      () => coordinator.reconcile(),
    ]) {
      const result = await op();
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe("RUNTIME_DISPOSED");
    }
  });

  it("isAvailable respeta provider.isAvailable() y el estado failed", async () => {
    const kernel = makeProvider("kernel", { isAvailable: () => false });
    const legacy = makeProvider("legacy");
    const created = RuntimeCoordinator.create({
      kernel: kernel as never,
      legacy: legacy as never,
      selectorOptions: { defaultMode: "Kernel" },
    });
    if (!created.ok) throw new Error("setup failed");
    const coordinator = created.value;
    const result = await coordinator.start();
    expect(result.ok).toBe(true);
    // kernel no disponible -> degrada a legacy
    if (result.ok) expect(result.value.appliedMode).toBe("Legacy");
  });

  it("providerStates refleja legacy y kernel cuando ambos existen", async () => {
    const kernel = makeProvider("kernel");
    const legacy = makeProvider("legacy");
    const created = RuntimeCoordinator.create({
      kernel: kernel as never,
      legacy: legacy as never,
    });
    if (!created.ok) throw new Error("setup failed");
    const states = created.value.providerStates();
    expect(states).toHaveLength(2);
    expect(states.map((s) => s.kind).sort()).toEqual(["kernel", "legacy"]);
  });

  it("stopSlot marca failed si stop() lanza", async () => {
    const kernel = makeProvider("kernel", {
      startImpl: () => () => {
        throw new Error("stop boom");
      },
    });
    const legacy = makeProvider("legacy");
    let mode: string | undefined;
    const created = RuntimeCoordinator.create({
      kernel: kernel as never,
      legacy: legacy as never,
      selectorOptions: {
        defaultMode: "Kernel",
        readMode: () => mode as never,
        writeMode: (m) => (mode = m),
      },
    });
    if (!created.ok) throw new Error("setup failed");
    const coordinator = created.value;
    await coordinator.start();
    await coordinator.setMode("Legacy");
    const states = coordinator.providerStates();
    const kernelState = states.find((s) => s.kind === "kernel");
    expect(kernelState?.state).toBe("failed");
  });

  it("startSlot que devuelve una Promise de stop se resuelve correctamente", async () => {
    const kernel = makeProvider("kernel", { startImpl: async () => () => undefined });
    const created = RuntimeCoordinator.create({
      kernel: kernel as never,
      selectorOptions: { defaultMode: "Kernel" },
    });
    if (!created.ok) throw new Error("setup failed");
    const result = await created.value.start();
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.started).toContain("kernel");
  });
});
