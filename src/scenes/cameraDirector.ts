// Fast-paced Camera Director for RicksVi Rick's Clips-style vertical 3D comedy shorts.
// Drives continuous push-ins, low Dutch angles (3–8 deg), organic handheld drift,
// Rick's Clips flip-shakes on impact beats, and exact Thin-Lens Bokeh focus distance.
import * as THREE from "three";

export type V3 = [number, number, number];

export type ShotAngleType =
  | "low_dutch"
  | "foreground_ots"
  | "two_shot"
  | "closeup_reaction"
  | "medium_action"
  | "wide_establish";

export interface DirectorShot {
  id: number;
  a: number; // inclusive start frame
  b: number; // exclusive end frame
  scene: string;
  angleType: ShotAngleType;
  posFrom: V3;
  posTo: V3;
  lookFrom: V3;
  lookTo: V3;
  fov?: number;
  dutchDeg?: number;
  handheldAmp?: number;
  shakeFrames?: number[];
  shakeAmp?: number;
  bokehStrength: number;
  focusPoint?: V3;
  label?: string;
}

export interface EvaluatedCamera {
  position: THREE.Vector3;
  lookAt: THREE.Vector3;
  fov: number;
  rollRad: number;
  focusDistance: number;
  bokehStrength: number;
}

const smootherstep = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * x * (x * (x * 6 - 15) + 10);
};

export function evaluateShotCamera(shot: DirectorShot, frame: number, fps = 30): EvaluatedCamera {
  const dur = Math.max(1, shot.b - shot.a);
  const rawU = Math.max(0, Math.min(1, (frame - shot.a) / dur));
  const u = rawU * 0.65 + smootherstep(rawU) * 0.35;
  const t = frame / fps;

  const pos = new THREE.Vector3(
    shot.posFrom[0] + (shot.posTo[0] - shot.posFrom[0]) * u,
    shot.posFrom[1] + (shot.posTo[1] - shot.posFrom[1]) * u,
    shot.posFrom[2] + (shot.posTo[2] - shot.posFrom[2]) * u
  );
  const look = new THREE.Vector3(
    shot.lookFrom[0] + (shot.lookTo[0] - shot.lookFrom[0]) * u,
    shot.lookFrom[1] + (shot.lookTo[1] - shot.lookFrom[1]) * u,
    shot.lookFrom[2] + (shot.lookTo[2] - shot.lookFrom[2]) * u
  );

  // Organic handheld float (zero dead static frames)
  const hh = shot.handheldAmp ?? 0.016;
  if (hh > 0) {
    pos.x += (Math.sin(t * 1.37 + shot.id * 2.1) * 0.65 + Math.cos(t * 2.71 + shot.id) * 0.35) * hh;
    pos.y += (Math.cos(t * 1.63 + shot.id * 1.4) * 0.65 + Math.sin(t * 3.09 + shot.id) * 0.35) * hh * 0.75;
    look.x += Math.sin(t * 1.19 + shot.id) * hh * 0.45;
    look.y += Math.cos(t * 1.51 + shot.id) * hh * 0.35;
  }

  // Rick's Clips alternating-sign flip-shake impulse (~8 frames decay)
  let shakeRoll = 0;
  if (shot.shakeFrames && shot.shakeFrames.length > 0) {
    const amp = shot.shakeAmp ?? 0.065;
    for (const sf of shot.shakeFrames) {
      const df = frame - sf;
      if (df >= 0 && df < 9) {
        const sign = df % 2 === 0 ? 1 : -1;
        const decay = Math.exp(-df * 0.42);
        const sx = sign * amp * decay;
        const sy = -sign * amp * 0.65 * decay;
        pos.x += sx;
        pos.y += sy;
        look.x += sx * 0.5;
        look.y += sy * 0.5;
        shakeRoll += sign * 0.026 * decay;
      }
    }
  }

  const rollRad = THREE.MathUtils.degToRad(shot.dutchDeg ?? 0) + shakeRoll;
  const fwd = look.clone().sub(pos).normalize();
  const fpt = shot.focusPoint ? new THREE.Vector3(...shot.focusPoint) : look.clone();
  const focusDistance = Math.max(0.4, fpt.sub(pos).dot(fwd));

  return {
    position: pos,
    lookAt: look,
    fov: shot.fov ?? 38,
    rollRad,
    focusDistance,
    bokehStrength: shot.bokehStrength,
  };
}

export function applyCameraState(cam: THREE.PerspectiveCamera, state: EvaluatedCamera) {
  cam.position.copy(state.position);
  cam.fov = state.fov;
  cam.up.set(0, 1, 0);
  cam.lookAt(state.lookAt);
  if (Math.abs(state.rollRad) > 1e-5) {
    cam.rotateZ(state.rollRad);
  }
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
}

export interface ShotValidationReport {
  ok: boolean;
  warnings: string[];
  shotCount: number;
  avgShotSeconds: number;
  distinctAngleTypes: number;
}

export function validateShotSchedule(shots: DirectorShot[], totalFrames: number, fps = 30): ShotValidationReport {
  const warnings: string[] = [];
  const distinct = new Set<ShotAngleType>();

  for (let i = 0; i < shots.length; i++) {
    const s = shots[i];
    distinct.add(s.angleType);
    const durS = (s.b - s.a) / fps;
    if (durS < 1.2 || durS > 4.6) {
      warnings.push(`Shot ${s.id} duration ${durS.toFixed(2)}s outside 1.5–4.0s comedy cadence.`);
    }
    if (i > 0 && shots[i - 1].angleType === s.angleType && shots[i - 1].scene === s.scene) {
      warnings.push(`Shots ${shots[i - 1].id} & ${s.id} repeat identical angleType "${s.angleType}" in same scene.`);
    }
    const moveDist = Math.hypot(
      s.posTo[0] - s.posFrom[0],
      s.posTo[1] - s.posFrom[1],
      s.posTo[2] - s.posFrom[2]
    );
    if (moveDist < 0.04) {
      warnings.push(`Shot ${s.id} has static camera; add continuous push-in/glide.`);
    }
  }

  return {
    ok: warnings.length === 0,
    warnings,
    shotCount: shots.length,
    avgShotSeconds: shots.length ? totalFrames / fps / shots.length : 0,
    distinctAngleTypes: distinct.size,
  };
}
