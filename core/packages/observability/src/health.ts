// Origen: Nokai Project — `src/core/framework/observability/types.ts` L35-47.
// Propietario semántico: `@pelayo2010/observability` (B04 §3.4, criterio C-4).
// Clasificación: contrato (tipos e interfaz pura).

/** Estado atómico de un chequeo de salud. */
export type HealthStatus = "ok" | "degraded" | "down";

/** Resultado de un chequeo concreto. */
export interface HealthReport {
  readonly name: string;
  readonly status: HealthStatus;
  readonly message?: string;
  readonly latencyMs?: number;
  /** epoch ms del momento del chequeo. */
  readonly checkedAt: number;
}

/** Chequeo de salud de un componente. */
export type HealthCheck = () => Promise<HealthReport> | HealthReport;

/** Registro de chequeos consultable. */
export interface HealthRegistry {
  register(check: HealthCheck): void;
  snapshot(): Promise<ReadonlyArray<HealthReport>>;
}
