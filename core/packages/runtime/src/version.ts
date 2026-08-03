// Origen: Nokai Project — `src/core/framework/version.ts` L21-44
// (`SEMVER_RE`, `isValidSemVer`, `parseSemVer`).
// Clasificación: factory (construcción de `SemVer`).
//
// B04 §3.3 y `IMPLEMENTATION_KERNEL_V1.md` D-K1: el tipo `SemVer` y las
// comparaciones puras viven en `@pelayo2010/kernel`; la construcción a partir de
// cadena vive aquí. `parseSemVer` devuelve `Result` en lugar de lanzar
// `VersionError` (ADR-004).

import type { Result } from "@pelayo2010/types";
import type { SemVer } from "@pelayo2010/kernel";
import type { RuntimeError } from "./errors.js";
import { coreError, err, ok } from "./result.js";

const SEMVER_RE =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?$/;

/** Predicado puro: ¿la cadena es un SemVer admitido por el Core? */
export function isValidSemVer(input: string): boolean {
  return SEMVER_RE.test(input);
}

/** Construye un `SemVer` a partir de su representación canónica. */
export function parseSemVer(input: string): Result<SemVer, RuntimeError> {
  const match = SEMVER_RE.exec(input);
  if (!match) {
    return err(
      coreError("RUNTIME_INVALID_ARGUMENT", `Invalid SemVer: "${input}"`, {
        input,
      }),
    );
  }
  const [, major, minor, patch, prerelease] = match;
  return ok({
    major: Number(major),
    minor: Number(minor),
    patch: Number(patch),
    prerelease: prerelease ? prerelease.split(".") : [],
    raw: input,
  });
}