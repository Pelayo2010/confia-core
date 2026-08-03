// Origen: Nokai Project — `src/core/framework/config/types.ts` L45-52 (`ConfigSource`)
// y `sources.ts` L1-7 (regla «las fuentes reciben datos ya cargados»).
// Clasificación: interfaz (contrato de fuente) + tipos estructurales.
//
// Las fábricas `staticSource` / `whitelistSource` NO se migran: contienen
// runtime, `Object.freeze` y lanzan excepciones (ver informe, D-3).

/** Nombre identificador de una fuente de configuración. */
export type ConfigSourceName = string;

/** Datos crudos entregados por el consumidor; sin interpretar ni validar. */
export type RawConfigInput = Readonly<Record<string, unknown>>;

/**
 * Fuente de configuración. No lee entorno, ficheros ni red: el consumidor
 * entrega los datos ya cargados. No valida: la validación es de frontera (ADR-002).
 */
export interface ConfigSource {
  readonly name: ConfigSourceName;
  readonly load: () => RawConfigInput;
}

/** Renombrado de clave aplicado al proyectar datos crudos sobre el esquema. */
export interface ConfigKeyMapping {
  readonly from: string;
  readonly to: string;
}
