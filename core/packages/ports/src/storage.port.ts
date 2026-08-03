// Origen: Nokai Project — `src/core/storage/storagePort.ts`.
// Propietario semántico: `storage`.

import type { PortResult } from "./common.js";

/** Referencia a un objeto almacenado. */
export interface StorageObjectRef {
  readonly bucket: string;
  readonly path: string;
}

/** Metadatos de un objeto almacenado. */
export interface StorageObjectMetadata {
  readonly size: number;
  readonly contentType?: string;
  readonly updatedAt?: string;
}

/** Opciones de subida. */
export interface StorageUploadOptions {
  readonly contentType?: string;
  readonly upsert?: boolean;
}

/** Almacenamiento de objetos binarios. */
export interface StoragePort {
  readonly upload: (
    ref: StorageObjectRef,
    content: ArrayBuffer,
    options?: StorageUploadOptions,
  ) => PortResult<StorageObjectRef>;
  readonly download: (ref: StorageObjectRef) => PortResult<ArrayBuffer>;
  readonly remove: (ref: StorageObjectRef) => PortResult<void>;
  readonly getMetadata: (ref: StorageObjectRef) => PortResult<StorageObjectMetadata>;
  readonly createSignedUrl: (
    ref: StorageObjectRef,
    expiresInSeconds: number,
  ) => PortResult<string>;
}