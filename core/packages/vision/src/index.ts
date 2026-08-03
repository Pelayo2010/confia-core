// @pelayo2010/vision — superficie pública del paquete (Nivel 7).
//
// Propietario semántico del dominio Vision (ADR-003): matemática de pose pura
// (2D y 3D), comparación, scoring de precisión, geometría de cuerpo y el
// contrato de detección. No conoce motor de inferencia, DOM ni proveedor:
// eso vive en `@pelayo2010/adapters`.
// Cero validación runtime (ADR-002), cero excepciones (ADR-004), cero externos.
// Emite JS: es matemática pura, no un paquete de sólo tipos.

export type {
  JointPoint,
  JointName,
  AngleName,
  Joints,
  Angles,
  PoseSnapshot,
  PoseLandmark,
} from "./pose-types.js";
export { LANDMARK_INDEX } from "./pose-types.js";

export {
  angleAtJoint,
  extractJoints,
  extractAngles,
  visibilityAverage,
  SKELETON_EDGES,
} from "./pose-angles.js";

export type {
  SimpleJoint,
  SimpleJointName,
  SimpleAngleName,
  SimpleJoints,
  SimpleAngles,
  SimplePoseSnapshot,
} from "./simple-pose.js";
export {
  angle2D,
  extractSimpleJoints,
  extractSimpleAngles,
  simpleVisibilityAverage,
  buildSimpleSnapshot,
} from "./simple-pose.js";

export type {
  JointStatus,
  IdealPose,
  JointDeviation,
  PoseComparisonResult,
  CompareOptions,
} from "./pose-comparison.js";
export { comparePose } from "./pose-comparison.js";

export type {
  IdealJointName,
  BodyPoint,
  IdealPoseTemplate,
  UserAnchor,
} from "./body-frame.js";
export { computeUserAnchor, projectToImage } from "./body-frame.js";

export type {
  JointCueInput,
  JointCueResult,
  JointCueResolver,
} from "./joint-cue.js";
export { resolveJointCue } from "./joint-cue.js";

export type {
  FrameSample,
  JointAccuracy,
  AccuracyVerdict,
  MainError,
  SessionAccuracy,
} from "./accuracy-score.js";
export { comparisonToFrame, scoreSession } from "./accuracy-score.js";

export type { VisionError, VisionErrorCode } from "./errors.js";
export type {
  VisionLandmark,
  VisionDetectionResult,
  VisionFrameSource,
  CoreVisionPort,
} from "./vision-port.js";
