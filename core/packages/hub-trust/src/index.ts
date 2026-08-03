// @pelayo2010/hub-trust — Hub Trust Layer.
//
// Capa de confianza agnóstica de dominio: un único modelo para todos los
// `entityKind`, score puro, explicabilidad estructurada y auditoría de
// neutralidad. No conoce ranking, matching, monetización ni proveedores.

export type {
  VerificationStatus,
  TrustLevel,
  VerificationSource,
  Certification,
  License,
  OpeningHoursSlot,
  Availability,
  ServiceScope,
  ContactChannels,
  ExternalProfile,
  DataQuality,
  HubTrustProfile,
} from "./profile.js";
export { emptyTrustProfile } from "./profile.js";

export type {
  TrustExplanationCode,
  TrustContribution,
  TrustExplanationItem,
  TrustExplanation,
} from "./explanation.js";
export { explanationItem } from "./explanation.js";

export type { TrustScoreWeights, TrustScoreConfig, TrustScoreResult } from "./score.js";
export { buildTrustScore, DEFAULT_TRUST_WEIGHTS } from "./score.js";

export { FORBIDDEN_TRUST_INPUT_KEYS, isForbiddenTrustKey, sanitizeTrustExtensions } from "./sanitize.js";

export {
  canonicalize,
  stableStringify,
  fingerprint,
  serializeTrustProfile,
  serializeTrustScore,
  trustProfileFingerprint,
  parseTrustProfile,
} from "./serialization.js";

export type { TrustMetadata } from "./metadata.js";
export {
  PROTECTED_SCORE_KEYS,
  toTrustMetadata,
  withTrustMetadata,
  withTrustMetadataList,
} from "./metadata.js";

export type {
  TrustInvariantCode,
  TrustNeutralityFinding,
  TrustNeutralityReport,
  TrustNeutralityInput,
} from "./neutrality.js";
export { auditTrustNeutrality } from "./neutrality.js";