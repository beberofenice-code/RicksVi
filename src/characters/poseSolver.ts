// Continuous micro-animation & walk-cycle solver for RicksVi animal characters.
// Guarantees zero dead/frozen frames with idle breathing, spring-eased beat reactions,
// reaction hops, squash & stretch, and natural walk cycles.
import { AnimalExpression, DialogueBeat } from "./types";

export interface MicroAnimResult {
  headTiltDeg: number;
  leanDeg: number;
  bobPx: number;
  hopMeters: number;
  squashY: number;
  armsDeg: [number, number];
  expressionOverride?: AnimalExpression;
}

export interface WalkCycleResult {
  legsDeg: [number, number];
  armsDeg: [number, number];
  bobPx: number;
}

/** Walk cycle: legs +/-22 deg and arms +/-15 deg in opposition with rhythmic vertical bob. */
export function evaluateWalkCycle(t: number, speed = 1.0, amp = 22): WalkCycleResult {
  const phase = t * Math.PI * 2 * 1.65 * speed;
  const s = Math.sin(phase);
  return {
    legsDeg: [s * amp, -s * amp],
    armsDeg: [-s * amp * 0.68, s * amp * 0.68],
    bobPx: -Math.abs(Math.cos(phase)) * 10,
  };
}

/** Continuous idle + beat-driven micro-animation for reacting or speaking characters. */
export function evaluateMicroAnim(
  frame: number,
  fps: number,
  opts: {
    seed?: number;
    beats?: DialogueBeat[];
    baseHeadTiltDeg?: number;
    baseLeanDeg?: number;
    excited?: boolean;
  } = {}
): MicroAnimResult {
  const t = frame / fps;
  const seed = opts.seed ?? 1;
  const excited = opts.excited ?? false;

  // Idle breathing & subtle life
  const breath = Math.sin(t * 2.5 + seed * 1.7);
  let bobPx = breath * (excited ? 4.5 : 2.6);
  let headTiltDeg = (opts.baseHeadTiltDeg ?? 0) + Math.sin(t * 1.35 + seed * 2.3) * (excited ? 3.2 : 1.6);
  let leanDeg = (opts.baseLeanDeg ?? 0) + Math.cos(t * 1.05 + seed * 0.9) * 1.2;
  let hopMeters = 0;
  let squashY = 1.0 + breath * 0.008;
  let armL = Math.sin(t * 2.1 + seed) * (excited ? 9 : 3.5);
  let armR = Math.cos(t * 1.9 + seed * 1.4) * (excited ? 9 : 3.5);
  let expressionOverride: AnimalExpression | undefined;

  if (opts.beats && opts.beats.length > 0) {
    for (const beat of opts.beats) {
      const df = frame - beat.frame;
      if (df >= 0) {
        if (beat.expression) {
          expressionOverride = beat.expression;
        }
        // Spring-damped impulse over ~18 frames
        if (df < 22) {
          const dt = df / fps;
          const env = Math.exp(-dt * 8.5);
          const spring = Math.sin(dt * 24.0) * 0.35 + 0.65;
          if (beat.headTiltDeg) headTiltDeg += beat.headTiltDeg * env * spring;
          if (beat.leanDeg) leanDeg += beat.leanDeg * env * spring;
          if (beat.hopMeters) {
            const hopPhase = Math.min(1, df / 11);
            hopMeters += Math.sin(hopPhase * Math.PI) * beat.hopMeters;
            if (df < 3) squashY -= 0.06 * (1 - df / 3);
            else if (df < 8) squashY += 0.05 * Math.sin(((df - 3) / 5) * Math.PI);
          }
          armL += 14 * env;
          armR += 14 * env;
        }
      }
    }
  }

  return {
    headTiltDeg,
    leanDeg,
    bobPx,
    hopMeters,
    squashY,
    armsDeg: [armL, armR],
    expressionOverride,
  };
}
