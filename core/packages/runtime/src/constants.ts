// Origen: Nokai Project — `src/core/framework/constants.ts` L7-8
// (`FRAMEWORK_NAME`, `FRAMEWORK_VERSION`).
// Clasificación: otro (identidad del proceso en ejecución).
//
// B04 A-6 asigna estas constantes a `runtime`. Los literales heredados
// (`nokai-core-framework`, `NOKAI_CORE`) se descartan por ADR-007.
// `ERROR_CODE_PREFIX` (origen L11) y `LIFECYCLE_STATES` (L14-20) NO se migran.

/** Identidad del runtime del Core en ejecución. */
export const RUNTIME_NAME = "confia-core-runtime" as const;

/** Versión del runtime del Core, alineada con la del paquete. */
export const RUNTIME_VERSION = "0.0.0" as const;