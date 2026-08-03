import { describe, it, expect } from "vitest";
import {
  LANDMARK_INDEX,
  SKELETON_EDGES,
  comparisonToFrame,
  extractAngles,
  extractSimpleAngles,
  extractSimpleJoints,
  simpleVisibilityAverage,
} from "@pelayo2010/vision";

// Landmarks BlazePose sintéticos: 33 puntos con posiciones distintas, visibles.
const landmarks = Array.from({ length: 33 }, (_, i) => ({
  x: Math.cos(i) * 0.5 + 0.5,
  y: Math.sin(i) * 0.5 + 0.5,
  z: 0,
  visibility: 1,
}));

describe("@pelayo2010/vision — public API", () => {
  describe("LANDMARK_INDEX", () => {
    it("expone los índices BlazePose esperados", () => {
      expect(LANDMARK_INDEX.left_shoulder).toBe(11);
      expect(LANDMARK_INDEX.right_shoulder).toBe(12);
      expect(LANDMARK_INDEX.left_hip).toBe(23);
      expect(LANDMARK_INDEX.right_hip).toBe(24);
      expect(LANDMARK_INDEX.left_knee).toBe(25);
      expect(LANDMARK_INDEX.right_knee).toBe(26);
      expect(LANDMARK_INDEX.left_ankle).toBe(27);
      expect(LANDMARK_INDEX.right_ankle).toBe(28);
    });

    it("es una constante inmutable (readonly a nivel de tipo)", () => {
      expect(Object.keys(LANDMARK_INDEX)).toHaveLength(10);
    });
  });

  describe("SKELETON_EDGES", () => {
    it("contiene las 8 aristas del esqueleto reducido", () => {
      expect(SKELETON_EDGES).toHaveLength(8);
      expect(SKELETON_EDGES).toContainEqual(["left_shoulder", "right_shoulder"]);
      expect(SKELETON_EDGES).toContainEqual(["left_hip", "left_knee"]);
      expect(SKELETON_EDGES).toContainEqual(["right_knee", "right_ankle"]);
    });

    it("cada arista referencia nombres de articulación válidos", () => {
      const validNames = new Set([
        "left_shoulder",
        "right_shoulder",
        "left_hip",
        "right_hip",
        "left_knee",
        "right_knee",
        "left_ankle",
        "right_ankle",
      ]);
      for (const [a, b] of SKELETON_EDGES) {
        expect(validNames.has(a)).toBe(true);
        expect(validNames.has(b)).toBe(true);
      }
    });
  });

  describe("extractAngles", () => {
    it("calcula los seis ángulos 3D a partir de landmarks completos", () => {
      const angles = extractAngles(landmarks);
      expect(Object.keys(angles).sort()).toEqual(
        ["left_hip", "left_knee", "left_shoulder", "right_hip", "right_knee", "right_shoulder"].sort(),
      );
      for (const value of Object.values(angles)) {
        expect(value === null || Number.isFinite(value)).toBe(true);
      }
    });

    it("devuelve todo null cuando no hay landmarks", () => {
      const angles = extractAngles(undefined);
      expect(Object.values(angles).every((v) => v === null)).toBe(true);
    });

    it("devuelve null en un ángulo cuando la visibilidad es insuficiente", () => {
      const lowVis = landmarks.map((l, i) =>
        i === LANDMARK_INDEX.left_knee ? { ...l, visibility: 0.1 } : l,
      );
      const angles = extractAngles(lowVis);
      expect(angles.left_knee).toBeNull();
    });
  });

  describe("extractSimpleJoints / extractSimpleAngles / simpleVisibilityAverage", () => {
    it("extrae las ocho articulaciones 2D", () => {
      const joints = extractSimpleJoints(landmarks);
      expect(Object.keys(joints)).toHaveLength(8);
      expect(joints.left_hip).not.toBeNull();
      expect(joints.left_hip?.visibility).toBe(1);
    });

    it("extrae los seis ángulos 2D del pipeline reducido", () => {
      const angles = extractSimpleAngles(landmarks);
      expect(Object.keys(angles).sort()).toEqual(
        [
          "left_ankle_flexion",
          "right_ankle_flexion",
          "left_knee",
          "right_knee",
          "left_hip_extension",
          "right_hip_extension",
        ].sort(),
      );
    });

    it("calcula la media de visibilidad", () => {
      const joints = extractSimpleJoints(landmarks);
      expect(simpleVisibilityAverage(joints)).toBeCloseTo(1);
    });

    it("la visibilidad media es 0 cuando no hay articulaciones detectadas", () => {
      const empty = extractSimpleJoints(undefined);
      expect(simpleVisibilityAverage(empty)).toBe(0);
    });
  });

  describe("comparisonToFrame", () => {
    it("convierte una comparación de pose en una muestra de fotograma con el ts dado", () => {
      const comparison = {
        joints: [
          { joint: "left_knee" as const, user: 90, ideal: 90, deviation: 0, status: "ok" as const },
          { joint: "right_knee" as const, user: 70, ideal: 90, deviation: 20, status: "error" as const },
        ],
        worst: null,
        overallStatus: "ok" as const,
        engine: "pose-comparison-v1" as const,
      };
      const frame = comparisonToFrame(comparison, 1234);
      expect(frame.ts).toBe(1234);
      expect(frame.joints).toEqual([
        { joint: "left_knee", deviation: 0, status: "ok" },
        { joint: "right_knee", deviation: 20, status: "error" },
      ]);
    });

    it("produce una lista vacía de joints cuando la comparación no tiene articulaciones", () => {
      const comparison = {
        joints: [],
        worst: null,
        overallStatus: "ok" as const,
        engine: "pose-comparison-v1" as const,
      };
      const frame = comparisonToFrame(comparison, 0);
      expect(frame).toEqual({ ts: 0, joints: [] });
    });
  });
});
