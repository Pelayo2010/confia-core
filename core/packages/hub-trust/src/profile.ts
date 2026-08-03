// Modelo canónico del Hub Trust Layer. Agnóstico de dominio: el Core no conoce
// especies, razas, mascotas ni ninguna vertical. El vocabulario específico de
// cada producto entra por `serviceScope.acceptedSubjectKinds`,
// `serviceScope.subjectRestrictions` y `extensions`.
//
// Un único modelo para TODOS los `entityKind` (profesional, servicio, producto,
// marca, partner, instalación…). No existen variantes por tipo de entidad.

import type { ISODateString, JsonObject } from "@pelayo2010/types";

/** Estado de verificación. Único eje editable por un proceso de verificación. */
export type VerificationStatus = "unverified" | "pending" | "verified" | "officialPartner";

/** Nivel de confianza. SIEMPRE calculado; nunca se persiste como dato editable. */
export type TrustLevel = "none" | "basic" | "standard" | "high" | "official";

/** Origen que respalda la verificación (registro oficial, colegio, documento…). */
export interface VerificationSource {
  readonly id: string;
  readonly kind: string;
  readonly verifiedAt?: ISODateString;
  readonly reference?: string;
}

/** Certificación acreditable. `verified` sólo lo fija el proceso de verificación. */
export interface Certification {
  readonly id: string;
  readonly name: string;
  readonly issuer: string;
  readonly issuedAt?: ISODateString;
  readonly expiresAt?: ISODateString;
  readonly verified: boolean;
}

/** Licencia o habilitación administrativa. */
export interface License {
  readonly id: string;
  readonly name: string;
  readonly authority: string;
  readonly number?: string;
  readonly validUntil?: ISODateString;
  readonly verified: boolean;
}

/** Franja horaria. `day` 0 = domingo … 6 = sábado. Horas en `HH:MM` local. */
export interface OpeningHoursSlot {
  readonly day: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  readonly opensAt: string;
  readonly closesAt: string;
}

/** Disponibilidad operativa declarada. */
export interface Availability {
  readonly openingHours: readonly OpeningHoursSlot[];
  /** Tiempo de respuesta declarado, en minutos. */
  readonly responseTimeMinutes?: number;
  /** Radio de servicio en km. Sólo aplica a entidades con cobertura física. */
  readonly serviceRadiusKm?: number;
  readonly online: boolean;
  readonly emergency: boolean;
}

/**
 * Alcance del servicio. Vocabulario abierto y opaco para el Core:
 * PetMind mapea aquí especies y restricciones de raza; NutorAI, patologías o
 * dietas; Mental Wellness, enfoques terapéuticos. El Core nunca los interpreta.
 */
export interface ServiceScope {
  readonly acceptedSubjectKinds: readonly string[];
  readonly subjectRestrictions: readonly string[];
  readonly specialties: readonly string[];
  readonly languages: readonly string[];
  readonly accessibilityOptions: readonly string[];
  readonly insurancesAccepted: readonly string[];
}

/** Canales de contacto declarados. */
export interface ContactChannels {
  readonly website?: string;
  readonly phone?: string;
  readonly email?: string;
  readonly address?: string;
}

/** Perfil externo verificable (registro público, directorio profesional…). */
export interface ExternalProfile {
  readonly platform: string;
  readonly url: string;
  readonly verified: boolean;
}

/** Calidad de datos observada. Valores normalizados 0..1. */
export interface DataQuality {
  readonly completeness: number;
  readonly consistency: number;
  /** Antigüedad de la última actualización de datos, en días. */
  readonly freshnessDays?: number;
}

/**
 * Perfil de confianza canónico. Extensible mediante `extensions` (JSON puro):
 * el Core lo transporta y lo serializa, pero NUNCA lo usa para puntuar.
 */
export interface HubTrustProfile {
  readonly entityId: string;
  /** Discriminante de dominio, opaco para el Core. */
  readonly entityKind: string;
  readonly verificationStatus: VerificationStatus;
  readonly verificationSources: readonly VerificationSource[];
  readonly certifications: readonly Certification[];
  readonly licenses: readonly License[];
  readonly serviceScope: ServiceScope;
  readonly availability: Availability;
  readonly contact: ContactChannels;
  readonly externalProfiles: readonly ExternalProfile[];
  readonly dataQuality: DataQuality;
  readonly lastVerifiedAt?: ISODateString;
  readonly extensions?: JsonObject;
}

/** Perfil mínimo vacío para una entidad sin datos. Determinista. */
export function emptyTrustProfile(entityId: string, entityKind: string): HubTrustProfile {
  return {
    entityId,
    entityKind,
    verificationStatus: "unverified",
    verificationSources: [],
    certifications: [],
    licenses: [],
    serviceScope: {
      acceptedSubjectKinds: [],
      subjectRestrictions: [],
      specialties: [],
      languages: [],
      accessibilityOptions: [],
      insurancesAccepted: [],
    },
    availability: { openingHours: [], online: false, emergency: false },
    contact: {},
    externalProfiles: [],
    dataQuality: { completeness: 0, consistency: 0 },
  };
}