// Origen: Nokai Project — `src/core/storage/storagePort.ts` L26-33 (parámetros
// `bucket`, `path`) y `@pelayo2010/ports` `storage.port.ts` (`StorageObjectRef`).
// Clasificación: tipo (value objects del dominio Storage).
// Propietario semántico: `storage` (ADR-003).

import type { Branded } from "@pelayo2010/types";

/** Contenedor lógico de objetos. El Core no conoce buckets concretos. */
export type StorageBucketId = Branded<string, "StorageBucketId">;

/** Ruta del objeto dentro del bucket. Opaca para el Core. */
export type StorageObjectPath = Branded<string, "StorageObjectPath">;

/** Referencia completa a un objeto almacenado. */
export interface StorageObjectRef {
  readonly bucket: StorageBucketId;
  readonly path: StorageObjectPath;
}

/** Metadatos observables de un objeto ya almacenado. */
export interface StorageObjectMetadata {
  readonly size: number;
  readonly contentType?: string;
  readonly updatedAt?: string;
}
