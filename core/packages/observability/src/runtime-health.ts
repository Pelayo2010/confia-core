// Origen: Nokai Project — `src/core/runtime/RuntimeHealth.ts` L22-93.
// Propietario semántico: `@pelayo2010/observability` (B04 §3.4 y ambigüedad A-2:
// es diagnóstico, aunque el origen lo aloje bajo `runtime/`; ADR-003 impone la
// propiedad semántica sobre la ubicación física). `runtime` lo consume por
// composición, no lo posee.
// Clasificación: contrato (tipos) + helper puro (`evaluateRuntimeHealth`).
//
// Dependencia declarada: `@pelayo2010/runtime`, únicamente `import type` de los
// tipos `RuntimeMode` y `RuntimeState`, que son propiedad de ese paquete
// (B04 §3.3). No hay ciclo: `runtime` no importa `observability`.

import type { RuntimeMode, RuntimeState } from "@pelayo2010/runtime";

/** Estado agregado del runtime. */
export type RuntimeHealthStatus = "healthy" | "degraded" | "blocked";

/** Estado observable de un proveedor de ejecución. */
export interface RuntimeProviderHealthSnapshot {
  readonly id: string;
  readonly kind: "legacy" | "kernel";
  readonly state: RuntimeState;
  readonly lastError: string | null;
}

/** Entrada ya materializada para evaluar la salud del runtime. */
export interface RuntimeHealthInput {
  /** Modo actualmente activo, o `null` si aún no se ha arrancado. */
  readonly activeMode: RuntimeMode | null;
  /** Modo preferido según la decisión vigente. */
  readonly preferredMode: RuntimeMode;
  readonly killSwitchActive: boolean;
  readonly killSwitchReason: string;
  readonly providers: ReadonlyArray<RuntimeProviderHealthSnapshot>;
  readonly initFailures: number;
  /** epoch ms del momento de la evaluación. */
  readonly checkedAt: number;
}

/** Resultado de la evaluación. */
export interface RuntimeHealthSnapshot {
  readonly status: RuntimeHealthStatus;
  readonly activeMode: RuntimeMode | null;
  readonly preferredMode: RuntimeMode;
  readonly killSwitchActive: boolean;
  readonly killSwitchReason: string;
  readonly providers: ReadonlyArray<RuntimeProviderHealthSnapshot>;
  readonly initFailures: number;
  readonly checkedAt: number;
}

/**
 * Regla de agregación (idéntica al origen, sin la rama de migración):
 * - `blocked`  si el kill switch está activo o algún proveedor está `failed`;
 * - `degraded` si hubo fallos de init o el modo activo difiere del preferido;
 * - `healthy`  en caso contrario.
 *
 * Función pura y determinista: no consulta relojes, selectores ni estado
 * externo; todo llega en `input`.
 */
export function evaluateRuntimeHealth(input: RuntimeHealthInput): RuntimeHealthSnapshot {
  const hasFailedProvider = input.providers.some((p) => p.state === "failed");
  let status: RuntimeHealthStatus = "healthy";
  if (input.killSwitchActive || hasFailedProvider) {
    status = "blocked";
  } else if (
    input.initFailures > 0 ||
    (input.activeMode !== null && input.activeMode !== input.preferredMode)
  ) {
    status = "degraded";
  }
  return Object.freeze({
    status,
    activeMode: input.activeMode,
    preferredMode: input.preferredMode,
    killSwitchActive: input.killSwitchActive,
    killSwitchReason: input.killSwitchReason,
    providers: input.providers,
    initFailures: input.initFailures,
    checkedAt: input.checkedAt,
  });
}
