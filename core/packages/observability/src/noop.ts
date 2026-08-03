// Origen: Nokai Project — `src/core/framework/observability/noop.ts` L20-86.
// Propietario semántico: `@pelayo2010/observability` (B04 §3.4).
// Clasificación: noop + helper puro.
//
// Cero I/O, cero timers, cero globals. Determinista: el único valor no puro es
// el reloj, que es inyectable (`clock`).

import type { HealthCheck, HealthRegistry, HealthReport } from "./health.js";
import type { KernelLogger } from "./log.js";
import { NOOP_LOGGER } from "./logger.js";
import type { MetricsSink } from "./metrics-sink.js";
import type { Observability } from "./observability.js";
import type { TraceSpan, Tracer } from "./tracing.js";
import { messageOf } from "./result.js";

/** Sink de métricas que descarta toda medida. */
export const NOOP_METRICS: MetricsSink = Object.freeze({
  counter(): void {
    /* noop */
  },
  gauge(): void {
    /* noop */
  },
  histogram(): void {
    /* noop */
  },
});

/** Span que ignora atributos y excepciones. */
export const NOOP_SPAN: TraceSpan = Object.freeze({
  setAttribute(): void {
    /* noop */
  },
  recordException(): void {
    /* noop */
  },
  end(): void {
    /* noop */
  },
});

/** Tracer que devuelve siempre `NOOP_SPAN`. */
export const NOOP_TRACER: Tracer = Object.freeze({
  startSpan(): TraceSpan {
    return NOOP_SPAN;
  },
});

/** Opciones del registro de chequeos en memoria. */
export interface InMemoryHealthRegistryOptions {
  /** Reloj inyectable; por defecto `Date.now`. */
  readonly clock?: () => number;
}

/**
 * Registro trivial de chequeos: permite registrar y consultar, sin persistir
 * ni programar ejecución automática. Estado mutable encapsulado.
 */
export class InMemoryHealthRegistry implements HealthRegistry {
  private readonly checks: HealthCheck[] = [];
  private readonly clock: () => number;

  constructor(options: InMemoryHealthRegistryOptions = {}) {
    this.clock = options.clock ?? ((): number => Date.now());
  }

  /** Registra un chequeo. Ignora valores que no sean función. */
  register(check: HealthCheck): void {
    if (typeof check !== "function") return;
    this.checks.push(check);
  }

  /** Número de chequeos registrados. */
  size(): number {
    return this.checks.length;
  }

  /** Vacía el registro. */
  clear(): void {
    this.checks.length = 0;
  }

  /**
   * Ejecuta todos los chequeos en orden de registro. Un chequeo que lance se
   * traduce a un informe `down`: el fallo queda aislado y nunca se propaga
   * (ADR-004).
   */
  async snapshot(): Promise<ReadonlyArray<HealthReport>> {
    const out: HealthReport[] = [];
    for (const check of this.checks) {
      try {
        out.push(await Promise.resolve(check()));
      } catch (cause) {
        out.push({
          name: "unknown",
          status: "down",
          message: messageOf(cause),
          checkedAt: this.clock(),
        });
      }
    }
    return Object.freeze(out);
  }
}

/** Construye un contenedor de observabilidad sin efectos. */
export function createNoopObservability(logger: KernelLogger = NOOP_LOGGER): Observability {
  const health = new InMemoryHealthRegistry();
  return Object.freeze({
    logger,
    metrics: NOOP_METRICS,
    tracer: NOOP_TRACER,
    health: {
      register: (check: HealthCheck): void => {
        health.register(check);
      },
      snapshot: (): Promise<ReadonlyArray<HealthReport>> => health.snapshot(),
    },
  });
}

/** Instancia compartida noop para consumidores que no personalizan nada. */
export const NOOP_OBSERVABILITY: Observability = createNoopObservability();
