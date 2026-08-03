# Sprint de Cierre S-1 — storage, realtime, vision

**Fecha:** 2026-07-27
**Alcance:** Nivel 7 del bootstrap. Tres paquetes independientes entre sí,
implementados en paralelo conforme al Architecture Freeze v1, ADR-001…ADR-007 y
B04_BOUNDARY_RESOLUTION.md.
**Origen canónico:** Nokai Project (N-1), lectura autorizada por ADR-006.

## 1. Resultado

| Paquete | Nivel | Depende de | Ficheros | Estado |
|---|---|---|---|---|
| `@pelayo2010/storage` | 7 | `types`, `ports` | 6 | Implementado |
| `@pelayo2010/realtime` | 7 | `types`, `ports` | 5 | Implementado |
| `@pelayo2010/vision` | 7 | `types`, `ports` | 9 | Implementado |

Verificación: `tsc -b --force` → exit 0. `eslint` sobre los tres paquetes → exit 0.
Grafo sin ciclos; ningún paquete de nivel 7 depende de otro de nivel 7.

## 2. @pelayo2010/storage

- `object-ref.ts` — `StorageBucketId`, `StorageObjectPath`, `StorageObjectRef`,
  `StorageObjectMetadata`.
- `upload.ts` — `StorageBody` (opaco), `StorageUploadOptions`,
  `StorageUploadOutcome`, `StorageAccessUrl`.
- `errors.ts` — 6 códigos `storage/*` sobre `CoreErrorOf` (ADR-004).
- `storage-port.ts` — `CoreStoragePort` (`getUrl`, `upload`, `removeMany`).

## 3. @pelayo2010/realtime

- `change-event.ts` — `RealtimeChannelName`, `RealtimeChangeEvent`,
  `RealtimeSubscriptionSpec`, `RealtimeChangePayload`, `RealtimeChangeListener`.
- `errors.ts` — 5 códigos `realtime/*`.
- `realtime-port.ts` — `RealtimeChannelHandle`, `CoreRealtimePort`. El payload
  de cambio es opaco: el Core no conoce el esquema físico de tablas.

## 4. @pelayo2010/vision

- `pose-types.ts` — `JointPoint`, `JointName`, `AngleName`, `Joints`, `Angles`,
  `PoseSnapshot`, `PoseLandmark`, `LANDMARK_INDEX`.
- `pose-angles.ts` — matemática 3D: `angleAtJoint`, `extractJoints`,
  `extractAngles`, `visibilityAverage`, `SKELETON_EDGES`.
- `simple-pose.ts` — pipeline reducido 2D: `angle2D`, `extractSimpleJoints`,
  `extractSimpleAngles`, `simpleVisibilityAverage`, `buildSimpleSnapshot`.
- `pose-comparison.ts` — `comparePose` y su modelo de desviación/estado.
- `body-frame.ts` — `computeUserAnchor`, `projectToImage`, `IdealPoseTemplate`.
- `joint-cue.ts` — contrato `JointCueResolver` + `resolveJointCue`.
- `accuracy-score.ts` — `scoreSession`, `comparisonToFrame`.
- `errors.ts` — 5 códigos `vision/*`.
- `vision-port.ts` — `CoreVisionPort` (`init`, `detectForVideo`, `dispose`).

Es el primer paquete del Core que emite JS de lógica sustantiva: es matemática
determinista y pura, sin dependencias externas, DOM ni proveedor.

## 5. Divergencias respecto al origen

| Id | Paquete | Divergencia | Motivo |
|---|---|---|---|
| D-V1 | storage | `remove(path)` → `removeMany(paths)` | Homogeneidad con el resto de puertos; el caso simple es un array de uno |
| D-V2 | storage/realtime | Retorno `PortResult` en lugar de valor directo o throw | ADR-004 |
| D-V3 | vision | `timestamp`/`ts` pasan a ser parámetro obligatorio | El Core no lee el reloj del sistema; determinismo y testabilidad |
| D-V4 | vision | Eliminado el registro singleton `setJointCueResolver`/`getJointCueResolver`; el resolver se inyecta por parámetro | Estado global mutable no migrable (mismo criterio que I-09) |
| D-V5 | vision | `JOINT_LABEL_ES` **no migrado**; `MainError.label`/`message` son opcionales y los aporta la vertical | El vocabulario corporal en es-ES es semántica de la vertical, no del Core |
| D-V6 | vision | Eliminados `setVisionPort`/`getVisionPort`/`hasVisionPort` | Singleton mutable y `throw` (ADR-002, ADR-004); la inyección corresponde a `adapters` |
| D-V7 | vision | `MP_INDEX` renombrado a `LANDMARK_INDEX` | Evita nombrar al proveedor en el Core; la numeración es la del formato de entrada |
| D-V8 | vision | Tipos de landmark propios (`PoseLandmark`, `VisionLandmark`) en vez de los del SDK | Cero dependencias externas en el Core |
| D-V9 | vision | `CoreVisionPort` convive con el `VisionPort<TFrame, TAnalysis>` genérico de `@pelayo2010/ports` | Aquél no modela el ciclo de vida del detector |

## 6. Incidencias abiertas

| Id | Descripción | Destino |
|---|---|---|
| I-38 | Duplicación conceptual entre `CoreStoragePort`/`CoreRealtimePort`/`CoreVisionPort` y los puertos estructurales homónimos de nivel 3 | Revisar en el cierre de `adapters` |
| I-39 | `@pelayo2010/vision` es el primer paquete con lógica no trivial y sin tests | Cubrir con Vitest antes del cierre del bootstrap |
| I-40 | Las etiquetas y textos de cue (D-V5) requieren un punto de inyección explícito en la vertical | Documentar en la guía de consumo del Core |
| I-41 | `StorageBody` y `VisionFrameSource` son `unknown`: el estrechamiento recae íntegro en `adapters` (ADR-002) | `adapters` |

## 7. Siguiente paso

Con S-1 cerrado, el nivel 7 queda pendiente sólo de `@pelayo2010/notifications`
(bloqueado por la ausencia de puerto en `@pelayo2010/ports`, ver
MIGRATION_CHECKPOINT_V2.md) y del paquete final `@pelayo2010/adapters`.
