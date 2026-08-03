// Origen: Nokai Project — `src/core/runtime/RuntimeProvider.ts` L16-25.
// Clasificación: otro (adaptador interno de arranque; B04 §3.3).

/** Naturaleza del orquestador que encapsula el proveedor. */
export type RuntimeProviderKind = "legacy" | "kernel";

/** Función de parada devuelta por `start()`. Idempotente por contrato. */
export type RuntimeStop = () => void | Promise<void>;

/** Proveedor de runtime: encapsula arranque y parada de un orquestador. */
export interface RuntimeProvider {
  readonly id: string;
  readonly kind: RuntimeProviderKind;
  /** Arranca el runtime y devuelve un `stop()` idempotente. */
  start(): RuntimeStop | Promise<RuntimeStop>;
  /** `true` si el proveedor está disponible en este entorno. */
  isAvailable?(): boolean;
}