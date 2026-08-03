// Origen: Nokai Project — `src/core/storage/storagePort.ts` L11-24
// (`StorageUploadOptions`, `StorageUploadResult`, `StorageBody`).
// Clasificación: tipo (contrato de datos de subida).

import type { StorageObjectRef } from "./object-ref.js";

/**
 * Contenido subible. Opaco para el Core (Blob, File, ArrayBuffer…): sólo el
 * adaptador conoce su forma concreta.
 */
export type StorageBody = unknown;

/** Opciones de subida admitidas por el contrato. */
export interface StorageUploadOptions {
  readonly contentType?: string;
  /** Sobrescribir si el objeto ya existe. */
  readonly upsert?: boolean;
  readonly cacheControl?: string;
}

/**
 * Resultado de una subida completada. El campo `error` del origen desaparece:
 * el fallo viaja por la rama `Err` de `Result` (ADR-004, divergencia D-S2).
 */
export interface StorageUploadOutcome {
  readonly ref: StorageObjectRef;
}

/** URL de acceso a un objeto; el adaptador decide si es firmada o pública. */
export interface StorageAccessUrl {
  readonly url: string;
  /** Vigencia solicitada en segundos; ausente si la URL es permanente. */
  readonly expiresInSeconds?: number;
}
