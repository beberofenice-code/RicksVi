// FryscraperShort: Complete 50s (1,500 frames @ 30fps, 720x1280) Three.js + Remotion
// Rick's Clips-style comedy animated short starring the unique RicksVi animal cast!
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { AnimalRig2D } from "../characters/AnimalRig2D";
import { useCastAssets } from "../characters/castLoader";
import { evaluateMicroAnim, evaluateWalkCycle } from "../characters/poseSolver";
import { CastId, SceneLightInfo } from "../characters/types";
import { FlashOverlay, PopCaptions, StampOverlay } from "../overlays/OverlayLayer";
import { applyCameraState, DirectorShot, evaluateShotCamera } from "./cameraDirector";
import { buildLondonStreetEnvironment } from "./environments/LondonStreetEnv";
import { buildScienceStageEnvironment } from "./environments/ScienceStageEnv";
import { buildVegasPoolEnvironment } from "./environments/VegasPoolEnv";
import { createProceduralEnvMap } from "./pbrTextures";
import { CinematicPostFX } from "./postfx";
import {
  CHARACTER_BEATS,
  FLASH_FRAMES,
  FPS,
  FRYSCRAPER_SHOTS,
  FRYSCRAPER_STAMPS,
  FRYSCRAPER_WORDS,
  HEIGHT,
  TOTAL_FRAMES,
  WIDTH,
} from "./fryscraperStory";

export const FRYSCRAPER_FRAMES = TOTAL_FRAMES;

const EPISODE_CAST: CastId[] = ["alfie", "marlowe", "digby", "barnaby", "juniper", "oswin", "otis"];

function findShot(frame: number): DirectorShot {
  return FRYSCRAPER_SHOTS.find((s) => frame >= s.a && frame < s.b) ?? FRYSCRAPER_SHOTS[FRYSCRAPER_SHOTS.length - 1];
}

const LondonAct: React.FC<{ shot: DirectorShot; frame: number }> = ({ shot, frame }) => {
  const { camera, scene, gl } = useThree();
  const overcast = shot.scene === "london_overcast";
  const fixed = shot.scene === "london_fixed";

  const bundle = useMemo(() => {
    const env = buildLondonStreetEnvironment();
    const alfie = new AnimalRig2D("alfie").setPosition(-1.1, 0.14, 0.55);
    const marlowe = new AnimalRig2D("marlowe").setPosition(-2.65, 0.14, 1.75);
    const digby = new AnimalRig2D("digby").setPosition(-1.2, 0.14, 1.15);
    const barnaby = new AnimalRig2D("barnaby").setPosition(-2.15, 0.14, 1.25);
    const oswin = new AnimalRig2D("oswin").setPosition(-2.05, 0.14, 0.85);

    const root = new THREE.Group();
    root.add(env.group, alfie.group, marlowe.group, digby.group, barnaby.group, oswin.group);
    return { env, alfie, marlowe, digby, barnaby, oswin, root };
  }, []);

  useEffect(() => {
    const envMap = createProceduralEnvMap(gl, overcast ? "london_overcast" : "london_sunny");
    scene.environment = envMap;
    scene.background = new THREE.Color(overcast ? "#7b8c9e" : "#7cb8ea");
    scene.fog = new THREE.Fog(overcast ? "#8796a8" : "#a8d2f0", 14, 34);
    return () => {
      envMap.dispose();
    };
  }, [gl, scene, overcast]);

  useEffect(() => {
    return () => {
      bundle.env.dispose();
      bundle.alfie.dispose();
      bundle.marlowe.dispose();
      bundle.digby.dispose();
      bundle.barnaby.dispose();
      bundle.oswin.dispose();
    };
  }, [bundle]);

  const t = frame / FPS;
  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);

  bundle.env.update(t, {
    overcast,
    showSunshade: fixed,
    beamStrength: overcast || fixed ? 0 : 1.0,
    showEgg: shot.id >= 8 && shot.id <= 9,
    smokeActive: !overcast && !fixed && shot.id >= 2 && shot.id <= 11,
  });

  const lightInfo: SceneLightInfo = overcast
    ? { tintColor: "#8ca4c4", tintStrength: 0.14, rimColor: "#d0deed", rimSide: 0, rimStrength: 0.14, brightness: 0.94 }
    : { tintColor: "#ffdca0", tintStrength: 0.08, rimColor: "#fff0b8", rimSide: 1, rimStrength: 0.28, brightness: 1.04 };

  // Visibility per beat
  const showAlfie = shot.id >= 4 && shot.id <= 6 || shot.id === 10 || shot.id === 11 || shot.id === 14;
  const showMarlowe = shot.id === 7;
  const showDigby = shot.id === 8 || shot.id === 9;
  const showBarnaby = shot.id === 8 || shot.id === 9;
  const showOswin = shot.id === 14;

  bundle.alfie.group.visible = showAlfie;
  bundle.marlowe.group.visible = showMarlowe;
  bundle.digby.group.visible = showDigby;
  bundle.barnaby.group.visible = showBarnaby;
  bundle.oswin.group.visible = showOswin;

  if (showAlfie) {
    const aAnim = evaluateMicroAnim(frame, FPS, { seed: 11, beats: CHARACTER_BEATS.alfie, excited: shot.id === 5 || shot.id === 6 });
    const walkingAway = shot.id === 4 && frame > 290;
    const walkC = evaluateWalkCycle(t, 1.1, 20);
    if (walkingAway) {
      const u = (frame - 290) / 55;
      bundle.alfie.setPosition(-1.1 - u * 1.1, 0.14, 0.55 + u * 0.4);
    } else {
      bundle.alfie.setPosition(-1.05, 0.14, 0.55);
    }
    bundle.alfie.update(
      cam,
      {
        view: walkingAway ? "side" : shot.id === 6 ? "front" : "tq",
        flip: walkingAway,
        expression: aAnim.expressionOverride ?? "neutral",
        armsDeg: walkingAway ? walkC.armsDeg : shot.id === 5 || shot.id === 6 ? [36, 36] : aAnim.armsDeg,
        legsDeg: walkingAway ? walkC.legsDeg : [0, 0],
        headTiltDeg: aAnim.headTiltDeg,
        leanDeg: aAnim.leanDeg,
        bobPx: walkingAway ? walkC.bobPx : aAnim.bobPx,
        hopMeters: aAnim.hopMeters,
        squashY: aAnim.squashY,
        heldProp: shot.id === 6 ? "mirror_chunk" : "none",
        light: lightInfo,
      },
      bundle.env.keyLightPos
    );
  }

  if (showMarlowe) {
    const mAnim = evaluateMicroAnim(frame, FPS, { seed: 22, beats: CHARACTER_BEATS.marlowe, excited: true });
    bundle.marlowe.update(
      cam,
      {
        view: "tq",
        expression: mAnim.expressionOverride ?? "disgust",
        armsDeg: [24 + mAnim.armsDeg[0], -18],
        headTiltDeg: mAnim.headTiltDeg,
        leanDeg: mAnim.leanDeg,
        bobPx: mAnim.bobPx,
        hopMeters: mAnim.hopMeters,
        squashY: mAnim.squashY,
        light: lightInfo,
      },
      bundle.env.keyLightPos
    );
  }

  if (showDigby) {
    const dAnim = evaluateMicroAnim(frame, FPS, { seed: 33, beats: CHARACTER_BEATS.digby, excited: true });
    bundle.digby.update(
      cam,
      {
        view: "tq",
        expression: dAnim.expressionOverride ?? "joy",
        armsDeg: [18, 28 + dAnim.armsDeg[1]],
        headTiltDeg: dAnim.headTiltDeg,
        leanDeg: dAnim.leanDeg,
        bobPx: dAnim.bobPx,
        hopMeters: dAnim.hopMeters,
        squashY: dAnim.squashY,
        heldProp: "frying_pan",
        light: lightInfo,
      },
      bundle.env.keyLightPos
    );
  }

  if (showBarnaby) {
    const bAnim = evaluateMicroAnim(frame, FPS, { seed: 44, beats: CHARACTER_BEATS.barnaby, excited: true });
    bundle.barnaby.update(
      cam,
      {
        view: "front",
        expression: bAnim.expressionOverride ?? "love",
        armsDeg: [28 + bAnim.armsDeg[0], 34 + bAnim.armsDeg[1]],
        headTiltDeg: bAnim.headTiltDeg,
        leanDeg: bAnim.leanDeg,
        bobPx: bAnim.bobPx,
        hopMeters: bAnim.hopMeters,
        squashY: bAnim.squashY,
        heldProp: "baguette",
        light: lightInfo,
      },
      bundle.env.keyLightPos
    );
  }

  if (showOswin) {
    const oAnim = evaluateMicroAnim(frame, FPS, { seed: 55, beats: CHARACTER_BEATS.oswin });
    bundle.oswin.update(
      cam,
      {
        view: "tq",
        expression: oAnim.expressionOverride ?? "embarrassed",
        armsDeg: [12, 30],
        headTiltDeg: oAnim.headTiltDeg,
        leanDeg: oAnim.leanDeg,
        bobPx: oAnim.bobPx,
        heldProp: "cash_stack",
        light: lightInfo,
      },
      bundle.env.keyLightPos
    );
  }

  return (
    <>
      <primitive object={bundle.root} dispose={null} />
      <CinematicPostFX
        focusDistance={camEval.focusDistance}
        bokehStrength={camEval.bokehStrength}
        bloomIntensity={overcast ? 0.25 : 0.72}
        bloomThreshold={1.16}
        bloomRadius={0.68}
      />
    </>
  );
};

const ScienceAct: React.FC<{ shot: DirectorShot; frame: number }> = ({ shot, frame }) => {
  const { camera, scene, gl } = useThree();

  const bundle = useMemo(() => {
    const env = buildScienceStageEnvironment();
    const juniper = new AnimalRig2D("juniper").setPosition(0.15, 0, -0.15);
    const root = new THREE.Group();
    root.add(env.group, juniper.group);
    return { env, juniper, root };
  }, []);

  useEffect(() => {
    const envMap = createProceduralEnvMap(gl, "science_studio");
    scene.environment = envMap;
    scene.background = new THREE.Color("#142138");
    scene.fog = new THREE.Fog("#162540", 7, 20);
    return () => {
      envMap.dispose();
      bundle.env.dispose();
      bundle.juniper.dispose();
    };
  }, [gl, scene, bundle]);

  const t = frame / FPS;
  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);
  bundle.env.update(t);

  const jAnim = evaluateMicroAnim(frame, FPS, { seed: 66, beats: CHARACTER_BEATS.juniper });
  bundle.juniper.update(
    cam,
    {
      view: "tq",
      expression: jAnim.expressionOverride ?? "determined",
      armsDeg: [10, 38 + jAnim.armsDeg[1]],
      headTiltDeg: jAnim.headTiltDeg,
      leanDeg: jAnim.leanDeg,
      bobPx: jAnim.bobPx,
      heldProp: "pointer",
      light: { tintColor: "#a2c0f0", tintStrength: 0.08, rimColor: "#ffd26a", rimSide: 1, rimStrength: 0.34, brightness: 1.03 },
    },
    bundle.env.keyLightPos
  );

  return (
    <>
      <primitive object={bundle.root} dispose={null} />
      <CinematicPostFX
        focusDistance={camEval.focusDistance}
        bokehStrength={camEval.bokehStrength}
        bloomIntensity={0.82}
        bloomThreshold={1.16}
        bloomRadius={0.72}
      />
    </>
  );
};

const VegasAct: React.FC<{ shot: DirectorShot; frame: number }> = ({ shot, frame }) => {
  const { camera, scene, gl } = useThree();

  const bundle = useMemo(() => {
    const env = buildVegasPoolEnvironment();
    const otis = new AnimalRig2D("otis").setPosition(-0.45, 0, 0.65);
    const root = new THREE.Group();
    root.add(env.group, otis.group);
    return { env, otis, root };
  }, []);

  useEffect(() => {
    const envMap = createProceduralEnvMap(gl, "vegas_pool");
    scene.environment = envMap;
    scene.background = new THREE.Color("#5cb5f5");
    scene.fog = new THREE.Fog("#8acbf7", 15, 36);
    return () => {
      envMap.dispose();
      bundle.env.dispose();
      bundle.otis.dispose();
    };
  }, [gl, scene, bundle]);

  const t = frame / FPS;
  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);
  bundle.env.update(t);

  const oAnim = evaluateMicroAnim(frame, FPS, { seed: 77, beats: CHARACTER_BEATS.otis, excited: shot.id === 17 });
  bundle.otis.update(
    cam,
    {
      view: shot.id === 17 ? "front" : "tq",
      expression: oAnim.expressionOverride ?? "smug",
      armsDeg: shot.id === 17 ? [42, 42] : oAnim.armsDeg,
      headTiltDeg: oAnim.headTiltDeg,
      leanDeg: oAnim.leanDeg,
      bobPx: oAnim.bobPx,
      hopMeters: oAnim.hopMeters,
      squashY: oAnim.squashY,
      light: { tintColor: "#ffe0a6", tintStrength: 0.1, rimColor: "#fff5cc", rimSide: -1, rimStrength: 0.34, brightness: 1.05 },
    },
    bundle.env.keyLightPos
  );

  return (
    <>
      <primitive object={bundle.root} dispose={null} />
      <CinematicPostFX
        focusDistance={camEval.focusDistance}
        bokehStrength={camEval.bokehStrength}
        bloomIntensity={0.8}
        bloomThreshold={1.16}
        bloomRadius={0.7}
      />
    </>
  );
};

export const FryscraperShort: React.FC = () => {
  const frame = useCurrentFrame();
  const ready = useCastAssets(EPISODE_CAST);
  const shot = findShot(frame);

  if (!ready) {
    return <AbsoluteFill style={{ backgroundColor: "#0e1218" }} />;
  }

  return (
    <AbsoluteFill style={{ backgroundColor: "#0e1218" }}>
      <ThreeCanvas
        width={WIDTH}
        height={HEIGHT}
        shadows="percentage"
        dpr={[1, 1]}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: THREE.NoToneMapping,
        }}
        camera={{ fov: 38, near: 0.1, far: 120 }}
      >
        {shot.scene.startsWith("london") && <LondonAct shot={shot} frame={frame} />}
        {shot.scene === "science" && <ScienceAct shot={shot} frame={frame} />}
        {shot.scene === "vegas" && <VegasAct shot={shot} frame={frame} />}
      </ThreeCanvas>

      <StampOverlay stamps={FRYSCRAPER_STAMPS} />
      <PopCaptions words={FRYSCRAPER_WORDS} enabled />
      <FlashOverlay flashFrames={FLASH_FRAMES} />
    </AbsoluteFill>
  );
};
