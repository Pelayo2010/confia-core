import { describe, expect, it } from "vitest";
import { RuntimeSelector, RUNTIME_SELECTOR_KEY } from "@pelayo2010/runtime";

describe("RuntimeSelector", () => {
  it("expone la clave canónica de preferencia global", () => {
    expect(RUNTIME_SELECTOR_KEY).toBe("runtime.global");
  });

  it("kill switch degradado cuando legacy fue retirado pero kernel disponible", () => {
    const selector = new RuntimeSelector({
      legacyAvailable: () => false,
      kernelAvailable: () => true,
    });
    selector.engageKillSwitch("incident");
    const decision = selector.decide();
    expect(decision.mode).toBe("Kernel");
    expect(decision.source).toBe("kill_switch");
    expect(decision.reason).toContain("degraded, legacy retired");
  });

  it("kill switch degrada a Legacy cuando legacy disponible", () => {
    const selector = new RuntimeSelector({ readMode: () => "Kernel" });
    selector.engageKillSwitch("razon larga ".repeat(30));
    const decision = selector.decide();
    expect(decision.mode).toBe("Legacy");
    expect(decision.killSwitchActive).toBe(true);
    expect(selector.killSwitchDetails().reason.length).toBeLessThanOrEqual(256);
  });

  it("engageKillSwitch usa 'unspecified' si la razón está vacía", () => {
    const selector = new RuntimeSelector();
    selector.engageKillSwitch("");
    expect(selector.killSwitchDetails().reason).toBe("unspecified");
  });

  it("healthBlocked fuerza Legacy con motivo health_blocked", () => {
    const selector = new RuntimeSelector({
      readMode: () => "Kernel",
      healthBlocked: () => true,
    });
    const decision = selector.decide();
    expect(decision.mode).toBe("Legacy");
    expect(decision.source).toBe("health_blocked");
  });

  it("degrada a Legacy si el modo preferido no es Legacy pero kernel no está disponible", () => {
    const selector = new RuntimeSelector({
      readMode: () => "Kernel",
      kernelAvailable: () => false,
    });
    const decision = selector.decide();
    expect(decision.mode).toBe("Legacy");
    expect(decision.source).toBe("kernel_unavailable");
  });

  it("fuerza Kernel si legacy no disponible pero kernel sí, y preferido no es Kernel", () => {
    const selector = new RuntimeSelector({
      readMode: () => "Shadow",
      legacyAvailable: () => false,
      kernelAvailable: () => true,
    });
    const decision = selector.decide();
    expect(decision.mode).toBe("Kernel");
    expect(decision.source).toBe("legacy_unavailable");
    expect(decision.reason).toContain("forced kernel");
  });

  it("degrada a Legacy si ni legacy ni kernel están disponibles", () => {
    const selector = new RuntimeSelector({
      readMode: () => "Shadow",
      legacyAvailable: () => false,
      kernelAvailable: () => false,
    });
    const decision = selector.decide();
    expect(decision.mode).toBe("Legacy");
    expect(decision.source).toBe("kernel_unavailable");
  });

  it("legacy_unavailable con ambos no disponibles cuando el preferido es Legacy", () => {
    const selector = new RuntimeSelector({
      readMode: () => "Legacy",
      legacyAvailable: () => false,
      kernelAvailable: () => false,
    });
    const decision = selector.decide();
    expect(decision.mode).toBe("Legacy");
    expect(decision.source).toBe("legacy_unavailable");
    expect(decision.reason).toContain("no kernel");
  });

  it("usa el modo declarado con source mode_source cuando todo disponible", () => {
    const selector = new RuntimeSelector({ readMode: () => "Compare" });
    const decision = selector.decide();
    expect(decision.mode).toBe("Compare");
    expect(decision.source).toBe("mode_source");
    expect(decision.reason).toBe("mode=Compare");
  });

  it("usa el modo por defecto con source default cuando no hay preferencia declarada", () => {
    const selector = new RuntimeSelector({ defaultMode: "Shadow" });
    const decision = selector.decide();
    expect(decision.source).toBe("default");
    expect(decision.reason).toBe("default=Shadow");
  });

  it("clock inyectado determina el timestamp de la decisión", () => {
    const selector = new RuntimeSelector({ clock: () => 12345 as never });
    expect(selector.decide().at).toBe(12345);
  });
});
