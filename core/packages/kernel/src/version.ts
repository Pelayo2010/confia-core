// Origen: Nokai Project — `src/core/framework/version.ts` L11-19 (`SemVer`),
// L47-49 (`isStable`), L60-94 (`compareSemVer`).
// Clasificación: contrato (`SemVer`) + helpers puros.
//
// Asignación por B04 A-5: la versión identifica capacidades y módulos, es
// identidad de composición, no política de publicación (ADR-007).
//
// Divergencias:
// - D-K1: `parseSemVer` (L28-44) e `isValidSemVer` (L24-26) NO se migran:
//   el primero lanza `VersionError` (ADR-004) y ambos son validación de
//   entrada en frontera (ADR-002 → `adapters`).
// - D-K2: `compareSemVer` sólo acepta `SemVer` ya construidos; el origen
//   aceptaba `string` y delegaba en `parseSemVer` (validación).

/** Versión semántica sin metadatos de build. */
export interface SemVer {
  readonly major: number;
  readonly minor: number;
  readonly patch: number;
  /** Identificadores prerelease ya separados por `.` (vacío si estable). */
  readonly prerelease: readonly string[];
  /** Representación canónica original (`1.2.3` o `1.2.3-rc.1`). */
  readonly raw: string;
}

/** `true` si la versión no tiene identificadores prerelease. */
export function isStable(version: SemVer): boolean {
  return version.prerelease.length === 0;
}

/** Orden semver total: negativo si `a < b`, `0` si iguales, positivo si `a > b`. */
export function compareSemVer(a: SemVer, b: SemVer): number {
  if (a.major !== b.major) return a.major - b.major;
  if (a.minor !== b.minor) return a.minor - b.minor;
  if (a.patch !== b.patch) return a.patch - b.patch;

  const aStable = a.prerelease.length === 0;
  const bStable = b.prerelease.length === 0;
  if (aStable && bStable) return 0;
  if (aStable) return 1;
  if (bStable) return -1;

  const len = Math.max(a.prerelease.length, b.prerelease.length);
  for (let i = 0; i < len; i++) {
    const ai = a.prerelease[i];
    const bi = b.prerelease[i];
    if (ai === undefined) return -1;
    if (bi === undefined) return 1;
    const aNum = /^\d+$/.test(ai);
    const bNum = /^\d+$/.test(bi);
    if (aNum && bNum) {
      const diff = Number(ai) - Number(bi);
      if (diff !== 0) return diff;
    } else if (aNum) {
      return -1;
    } else if (bNum) {
      return 1;
    } else if (ai !== bi) {
      return ai < bi ? -1 : 1;
    }
  }
  return 0;
}