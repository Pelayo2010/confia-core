// Origen: Nokai Project — `src/core/storage/storagePort.ts` L26-34
// (`StoragePort.getUrl`, `upload`, `remove`).
// Clasificación: contrato / interfaz (puerto de dominio).
//
// `@pelayo2010/ports` L3 ya declara un `StoragePort` estructural con
// `upload/download/remove/getMetadata/createSignedUrl`. Este puerto cubre las
// operaciones del origen que aquel no modela (URL con vigencia opcional,
// borrado por lotes) usando el vocabulario propio del dominio. Mismo criterio
// que I-07, I-12 e I-14 de niveles anteriores.

import type { PortResult } from "@pelayo2010/ports";
import type { StorageObjectRef } from "./object-ref.js";
import type {
  StorageAccessUrl,
  StorageBody,
  StorageUploadOptions,
  StorageUploadOutcome,
} from "./upload.js";

/** Contrato de almacenamiento de objetos propio del dominio Storage. */
export interface CoreStoragePort {
  /**
   * URL accesible para un objeto. El adaptador decide si la firma o devuelve
   * la pública, según la naturaleza del bucket.
   */
  readonly getUrl: (
    ref: StorageObjectRef,
    expiresInSeconds?: number,
  ) => PortResult<StorageAccessUrl>;
  readonly upload: (
    ref: StorageObjectRef,
    body: StorageBody,
    options?: StorageUploadOptions,
  ) => PortResult<StorageUploadOutcome>;
  /** Borrado por lotes dentro de un mismo bucket. */
  readonly removeMany: (
    refs: readonly StorageObjectRef[],
  ) => PortResult<readonly StorageObjectRef[]>;
}
