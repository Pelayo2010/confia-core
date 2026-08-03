// Adaptador del dominio Storage. El cliente concreto (Supabase Storage, S3…)
// se inyecta como forma estructural: IMPORT_RULES R-5 prohíbe importar
// `@supabase/*` dentro de `packages/**` (ver incidencia I-46).
// Toda excepción del proveedor se traduce a `Result` (ADR-004).

import type { AsyncResult } from "@pelayo2010/types";
import type {
  CoreStoragePort,
  StorageAccessUrl,
  StorageBody,
  StorageError,
  StorageObjectRef,
  StorageUploadOptions,
  StorageUploadOutcome,
} from "@pelayo2010/storage";
import { coreError, err, messageOf, ok } from "../result.js";

/** Operaciones de un bucket del proveedor. */
export interface StorageBucketClient {
  upload(
    path: string,
    body: StorageBody,
    options?: {
      readonly contentType?: string;
      readonly upsert?: boolean;
      readonly cacheControl?: string;
    },
  ): Promise<{ readonly error?: unknown }> | { readonly error?: unknown };
  remove(
    paths: readonly string[],
  ): Promise<{ readonly error?: unknown }> | { readonly error?: unknown };
  createSignedUrl(
    path: string,
    expiresInSeconds: number,
  ):
    | Promise<{ readonly data?: { readonly signedUrl?: string } | null; readonly error?: unknown }>
    | { readonly data?: { readonly signedUrl?: string } | null; readonly error?: unknown };
  getPublicUrl(path: string): { readonly data: { readonly publicUrl: string } };
}

/** Cliente de almacenamiento del proveedor. */
export interface StorageClient {
  from(bucket: string): StorageBucketClient;
}

function failure(code: StorageError["code"], message: string, details?: Record<string, string>): StorageError {
  return coreError(code, message, details);
}

/** Construye un `CoreStoragePort` sobre el cliente inyectado. */
export function createStoragePortAdapter(client: StorageClient): CoreStoragePort {
  const upload = async (
    ref: StorageObjectRef,
    body: StorageBody,
    options?: StorageUploadOptions,
  ): AsyncResult<StorageUploadOutcome, StorageError> => {
    try {
      const outcome = await Promise.resolve(client.from(ref.bucket).upload(ref.path, body, options));
      if (outcome.error !== undefined && outcome.error !== null) {
        return err(
          failure("storage/provider-unavailable", `upload failed: ${messageOf(outcome.error)}`, {
            bucket: ref.bucket,
            path: ref.path,
          }),
        );
      }
      return ok({ ref });
    } catch (cause) {
      return err(
        failure("storage/provider-unavailable", `upload threw: ${messageOf(cause)}`, {
          bucket: ref.bucket,
          path: ref.path,
        }),
      );
    }
  };

  const getUrl = async (
    ref: StorageObjectRef,
    expiresInSeconds?: number,
  ): AsyncResult<StorageAccessUrl, StorageError> => {
    try {
      if (expiresInSeconds === undefined) {
        const publicUrl = client.from(ref.bucket).getPublicUrl(ref.path).data.publicUrl;
        if (publicUrl.length === 0) {
          return err(failure("storage/object-not-found", "empty public url", { path: ref.path }));
        }
        return ok({ url: publicUrl });
      }
      const signed = await Promise.resolve(
        client.from(ref.bucket).createSignedUrl(ref.path, expiresInSeconds),
      );
      const url = signed.data?.signedUrl;
      if (signed.error !== undefined && signed.error !== null) {
        return err(
          failure("storage/access-denied", `sign failed: ${messageOf(signed.error)}`, {
            path: ref.path,
          }),
        );
      }
      if (url === undefined || url.length === 0) {
        return err(failure("storage/object-not-found", "empty signed url", { path: ref.path }));
      }
      return ok({ url, expiresInSeconds });
    } catch (cause) {
      return err(
        failure("storage/provider-unavailable", `getUrl threw: ${messageOf(cause)}`, {
          path: ref.path,
        }),
      );
    }
  };

  const removeMany = async (
    refs: readonly StorageObjectRef[],
  ): AsyncResult<readonly StorageObjectRef[], StorageError> => {
    if (refs.length === 0) return ok([]);
    const first = refs[0];
    if (first === undefined) return ok([]);
    const bucket = first.bucket;
    if (refs.some((ref) => ref.bucket !== bucket)) {
      return err(
        failure("storage/bucket-not-found", "removeMany requires a single bucket", { bucket }),
      );
    }
    try {
      const outcome = await Promise.resolve(
        client.from(bucket).remove(refs.map((ref) => ref.path)),
      );
      if (outcome.error !== undefined && outcome.error !== null) {
        return err(
          failure("storage/provider-unavailable", `remove failed: ${messageOf(outcome.error)}`, {
            bucket,
          }),
        );
      }
      return ok(refs);
    } catch (cause) {
      return err(
        failure("storage/provider-unavailable", `remove threw: ${messageOf(cause)}`, { bucket }),
      );
    }
  };

  return { getUrl, upload, removeMany };
}