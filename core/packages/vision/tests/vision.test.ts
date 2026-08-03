import { describe, it, expect } from "vitest";
import {
  angleAtJoint,
  extractJoints,
  visibilityAverage,
  angle2D,
  buildSimpleSnapshot,
  comparePose,
  computeUserAnchor,
  projectToImage,
  resolveJointCue,
  scoreSession
} from "@pelayo2010/vision";

describe("vision", () => {
  // Mock landmarks con posiciones distintas para evitar escala cero
  const lms = Array.from({ length: 33 }, (_, i) => ({ 
    x: i / 33, 
    y: i / 33, 
    z: 0, 
    visibility: 1 
  }));

  describe("angles", () => {
    it("angleAtJoint", () => {
      const a = { x: 0, y: 1, visibility: 1 };
      const b = { x: 0, y: 0, visibility: 1 };
      const c = { x: 1, y: 0, visibility: 1 };
      expect(angleAtJoint(a as any, b as any, c as any)).toBeCloseTo(90);
    });

    it("visibilityAverage", () => {
      const joints = extractJoints(lms);
      expect(visibilityAverage(joints)).toBe(1);
    });
  });

  describe("simple pose", () => {
    it("angle2D", () => {
      expect(angle2D({ x: 0, y: 1 }, { x: 0, y: 0 }, { x: 1, y: 0 })).toBeCloseTo(90);
    });

    it("snapshot", () => {
      const snap = buildSimpleSnapshot(lms);
      expect(snap.angles.left_knee).toBeDefined();
    });
  });

  describe("comparison", () => {
    it("comparePose", () => {
      const snap = buildSimpleSnapshot(lms);
      const res = comparePose(snap.angles, { left_knee: 90 });
      expect(res.overallStatus).toBeDefined();
    });
  });

  describe("body frame", () => {
    it("anchor and project", () => {
      const joints = extractJoints(lms);
      const anchor = computeUserAnchor(joints as any);
      expect(anchor).not.toBeNull();
      if (anchor) {
        const p = projectToImage({ x: 1, y: 1 }, anchor);
        expect(p.x).toBeDefined();
        expect(anchor.scale).toBeGreaterThan(0);
      }
    });
  });

  describe("cues", () => {
    it("resolveJointCue", () => {
      const res = resolveJointCue({} as any, () => ({ message: "ok" }));
      expect(res?.message).toBe("ok");
    });
  });

  describe("scoring", () => {
    it("scoreSession", () => {
      const frames = Array.from({ length: 20 }, (_, i) => ({
        ts: i * 100,
        joints: [{ joint: "left_knee", deviation: 0, status: "ok" }]
      }));
      const res = scoreSession(frames as any);
      expect(res.score).toBeGreaterThan(0);
    });
  });
});
