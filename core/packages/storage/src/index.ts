// @pelayo2010/storage — superficie pública del paquete (Nivel 7).
//
// Propietario semántico del dominio Storage (ADR-003): referencias, metadatos,
// opciones de subida, códigos de error y el contrato de objetos. No conoce
// proveedores, buckets concretos ni políticas: eso vive en `@pelayo2010/adapters`.
// Cero validación runtime (ADR-002), cero excepciones (ADR-004), cero externos.

export type {
  StorageBucketId,
  StorageObjectPath,
  StorageObjectRef,
  StorageObjectMetadata,
} from "./object-ref.js";
export type {
  StorageBody,
  StorageUploadOptions,
  StorageUploadOutcome,
  StorageAccessUrl,
} from "./upload.js";
export type { StorageError, StorageErrorCode } from "./errors.js";
export type { CoreStoragePort } from "./storage-port.js";
