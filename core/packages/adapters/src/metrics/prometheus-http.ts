// Publicación HTTP del scrape de Prometheus. `PrometheusExporter.scrape()`
// devuelve texto y no abre servidor (exclusión documentada en
// `IMPLEMENTATION_METRICS_V1.md` §3): la publicación es de frontera y vive
// aquí, sin abrir sockets ni depender de ningún framework HTTP.

import type { PrometheusExporter } from "@pelayo2010/metrics";

/** Respuesta HTTP estructural. El transporte concreto lo aporta el anfitrión. */
export interface HttpTextResponse {
  readonly status: number;
  readonly headers: Readonly<Record<string, string>>;
  readonly body: string;
}

const CONTENT_TYPE = "text/plain; version=0.0.4; charset=utf-8";

/**
 * Construye el manejador del endpoint de scrape. Aísla cualquier fallo del
 * exportador y devuelve 500 con cuerpo vacío en lugar de propagarlo.
 */
export function createPrometheusScrapeHandler(
  exporter: PrometheusExporter,
): () => HttpTextResponse {
  return () => {
    try {
      return {
        status: 200,
        headers: { "content-type": CONTENT_TYPE },
        body: exporter.scrape(),
      };
    } catch {
      return { status: 500, headers: { "content-type": CONTENT_TYPE }, body: "" };
    }
  };
}