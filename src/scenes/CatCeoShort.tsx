// CatCeoShort: Complete 60.0s (1,800 frames @ 30fps, 720x1280) Three.js + Remotion
// Rick's Clips-style comedy animated short starring Marlowe the Cat & the RicksVi animal cast!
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
import { buildCorporateOfficeEnvironment, OfficeScreenMode } from "./environments/CorporateOfficeEnv";
import { buildLondonStreetEnvironment } from "./environments/LondonStreetEnv";
import { createProceduralEnvMap } from "./pbrTextures";
import { CinematicPostFX } from "./postfx";
import {
  CAT_CEO_BEATS,
  CAT_CEO_FLASH_FRAMES,
  CAT_CEO_SHOTS,
  CAT_CEO_STAMPS,
  CAT_CEO_WORDS,
  FPS,
  HEIGHT,
  TOTAL_FRAMES,
  WIDTH,
} from "./catCeoStory";

export const CAT_CEO_FRAMES = TOTAL_FRAMES;

const EPISODE_CAST: CastId[] = ["marlowe", "juniper", "oswin", "digby", "barnaby", "alfie"];

function findShot(frame: number): DirectorShot {
  return CAT_CEO_SHOTS.find((s) => frame >= s.a && frame < s.b) ?? CAT_CEO_SHOTS[CAT_CEO_SHOTS.length - 1];
}

const StreetWalkAct: React.FC<{ shot: DirectorShot; frame: number }> = ({ shot, frame }) => {
  const { camera, scene, gl } = useThree();

  const bundle = useMemo(() => {
    const env = buildLondonStreetEnvironment();
    const marlowe = new AnimalRig2D("marlowe").setPosition(-1.35, 0.14, 0.55);
    const root = new THREE.Group();
    root.add(env.group, marlowe.group);
    return { env, marlowe, root };
  }, []);

  useEffect(() => {
    const envMap = createProceduralEnvMap(gl, "london_sunny");
    scene.environment = envMap;
    scene.background = new THREE.Color("#7cb8ea");
    scene.fog = new THREE.Fog("#a8d2f0", 14, 34);
    return () => {
      envMap.dispose();
      bundle.env.dispose();
      bundle.marlowe.dispose();
    };
  }, [gl, scene, bundle]);

  const t = frame / FPS;
  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);

  bundle.env.update(t, {
    overcast: false,
    showSunshade: true,
    beamStrength: 0,
    showEgg: false,
    smokeActive: false,
  });

  const walk = evaluateWalkCycle(t, 1.35, 22);
  const mAnim = evaluateMicroAnim(frame, FPS, { seed: 21, beats: CAT_CEO_BEATS.marlowe });
  const u = Math.max(0, Math.min(1, frame / 132));
  bundle.marlowe.setPosition(-1.65 + u * 0.95, 0.14, 0.85 - u * 0.45);
  bundle.marlowe.update(
    cam,
    {
      view: shot.id === 2 ? "side" : "tq",
      expression: mAnim.expressionOverride ?? "determined",
      armsDeg: [walk.armsDeg[0], 24],
      legsDeg: walk.legsDeg,
      headTiltDeg: mAnim.headTiltDeg,
      leanDeg: mAnim.leanDeg,
      bobPx: walk.bobPx,
      heldProp: "resume",
      light: { tintColor: "#ffe2aa", tintStrength: 0.08, rimColor: "#fff4c6", rimSide: 1, rimStrength: 0.28, brightness: 1.04 },
    },
    bundle.env.keyLightPos
  );

  return (
    <>
      <primitive object={bundle.root} dispose={null} />
      <CinematicPostFX
        focusDistance={camEval.focusDistance}
        bokehStrength={camEval.bokehStrength}
        bloomIntensity={0.62}
        bloomThreshold={1.16}
        bloomRadius={0.65}
      />
    </>
  );
};

const CorporateOfficeAct: React.FC<{ shot: DirectorShot; frame: number }> = ({ shot, frame }) => {
  const { camera, scene, gl } = useThree();
  const isBoard = shot.scene === "boardroom";

  const bundle = useMemo(() => {
    const env = buildCorporateOfficeEnvironment();
    const marlowe = new AnimalRig2D("marlowe").setPosition(0, 0, -0.32);
    const juniper = new AnimalRig2D("juniper").setPosition(0.95, 0, -0.32);
    const oswin = new AnimalRig2D("oswin").setPosition(1.35, 0, -0.25);
    const digby = new AnimalRig2D("digby").setPosition(1.15, 0, -0.55);
    const barnaby = new AnimalRig2D("barnaby").setPosition(-1.25, 0, -0.38);
    const alfie = new AnimalRig2D("alfie").setPosition(-1.45, 0, -0.28);

    const root = new THREE.Group();
    root.add(env.group, marlowe.group, juniper.group, oswin.group, digby.group, barnaby.group, alfie.group);
    return { env, marlowe, juniper, oswin, digby, barnaby, alfie, root };
  }, []);

  useEffect(() => {
    const envMap = createProceduralEnvMap(gl, isBoard ? "boardroom_gold" : "office_sunset");
    scene.environment = envMap;
    scene.background = new THREE.Color(isBoard ? "#1d2c4a" : "#89b7e2");
    scene.fog = new THREE.Fog(isBoard ? "#1e2c48" : "#9ec2e4", 12, 32);
    return () => {
      envMap.dispose();
    };
  }, [gl, scene, isBoard]);

  useEffect(() => {
    return () => {
      bundle.env.dispose();
      bundle.marlowe.dispose();
      bundle.juniper.dispose();
      bundle.oswin.dispose();
      bundle.digby.dispose();
      bundle.barnaby.dispose();
      bundle.alfie.dispose();
    };
  }, [bundle]);

  const t = frame / FPS;
  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(shot, frame, FPS);
  applyCameraState(cam, camEval);

  // Compute dynamic environment states from frame & shot
  let mugFallProgress = 0;
  if (shot.id === 9) {
    mugFallProgress = Math.max(0, Math.min(0.85, (frame - 725) / 88));
  } else if (shot.id === 10) {
    mugFallProgress = frame < 847 ? 0.85 + ((frame - 815) / 32) * 0.15 : 1.0;
  } else if (shot.id === 11) {
    mugFallProgress = 1.0;
  }

  let screenMode: OfficeScreenMode = "budget";
  if (shot.id === 3 || shot.id >= 16) screenMode = "skyrocket";
  else if (shot.id === 15) screenMode = "approved";

  const laptopKnocked = shot.id >= 14 && shot.id <= 17 && frame >= 1132;
  const confettiActive = shot.id === 3 || shot.id === 16 || shot.id === 17 || shot.id === 18;
  const showCeoDesk = shot.id === 3 || shot.id >= 18;
  const laserActive = shot.id === 21;

  bundle.env.update(t, {
    mode: isBoard ? "boardroom" : "interview",
    mugFallProgress,
    laptopKnocked,
    screenMode,
    confettiActive,
    showCeoDesk,
    laserActive,
  });

  const lightInfo: SceneLightInfo = isBoard
    ? { tintColor: "#ffdca8", tintStrength: 0.09, rimColor: "#ffe49e", rimSide: -1, rimStrength: 0.32, brightness: 1.04 }
    : { tintColor: "#fff0d6", tintStrength: 0.07, rimColor: "#fff8e0", rimSide: 1, rimStrength: 0.24, brightness: 1.04 };

  // Character visibility & staging per beat
  const showMarlowe = shot.id !== 11 && shot.id !== 17;
  const showJuniper = !isBoard && shot.id !== 6 && shot.id !== 8 && shot.id !== 9;
  const showOswin = shot.id === 11 || shot.id === 12 || shot.id === 17 || shot.id === 20;
  const showDigby = shot.id === 12 || shot.id === 13 || shot.id === 17;
  const showBarnaby = shot.id === 12 || shot.id === 17 || shot.id === 20;
  const showAlfie = shot.id === 4 || shot.id === 21;

  bundle.marlowe.group.visible = showMarlowe;
  bundle.juniper.group.visible = showJuniper;
  bundle.oswin.group.visible = showOswin;
  bundle.digby.group.visible = showDigby;
  bundle.barnaby.group.visible = showBarnaby;
  bundle.alfie.group.visible = showAlfie;

  if (showMarlowe) {
    const mAnim = evaluateMicroAnim(frame, FPS, {
      seed: 101,
      beats: CAT_CEO_BEATS.marlowe,
      excited: shot.id === 14 || shot.id === 21,
    });
    const mx = isBoard ? 0.0 : -0.65;
    const mz = shot.id === 9 ? 0.05 : -0.32;
    const napLean = shot.id === 14 && frame >= 1172 ? 18 : shot.id === 15 ? 14 : mAnim.leanDeg;

    bundle.marlowe.setPosition(mx, 0.14, mz);

    let mProp: "none" | "resume" | "ceo_trophy" | "cash_stack" = "none";
    if (shot.id === 4 || shot.id === 6) mProp = "resume";
    else if (shot.id === 3 || shot.id === 20) mProp = "ceo_trophy";
    else if (shot.id === 18 || shot.id === 19) mProp = "cash_stack";

    const pushingArm = shot.id === 9 ? [48, -14] as [number, number] :
      shot.id === 14 && frame < 1172 ? [55, 45] as [number, number] :
      shot.id === 21 ? [52, 48] as [number, number] :
      [mAnim.armsDeg[0] + 10, mAnim.armsDeg[1] + 14] as [number, number];

    bundle.marlowe.update(
      cam,
      {
        view: shot.id === 6 || shot.id === 8 || shot.id === 19 || shot.id === 21 ? "front" : "tq",
        expression: mAnim.expressionOverride ?? "smug",
        armsDeg: pushingArm,
        headTiltDeg: mAnim.headTiltDeg,
        leanDeg: napLean,
        bobPx: mAnim.bobPx,
        hopMeters: mAnim.hopMeters,
        squashY: mAnim.squashY,
        heldProp: mProp,
        light: lightInfo,
      },
      bundle.env.keyLightPos
    );
  }

  if (showJuniper) {
    const jAnim = evaluateMicroAnim(frame, FPS, {
      seed: 202,
      beats: CAT_CEO_BEATS.juniper,
      excited: shot.id === 10 || shot.id === 11,
    });
    bundle.juniper.setPosition(shot.id === 11 ? 0.45 : 0.92, 0, -0.32);
    bundle.juniper.update(
      cam,
      {
        view: shot.id === 5 || shot.id === 10 ? "front" : "tq",
        flip: true,
        expression: jAnim.expressionOverride ?? "neutral",
        armsDeg: shot.id === 10 || shot.id === 11 ? [36, 36] : [14, 26 + jAnim.armsDeg[1]],
        headTiltDeg: jAnim.headTiltDeg,
        leanDeg: jAnim.leanDeg,
        bobPx: jAnim.bobPx,
        hopMeters: jAnim.hopMeters,
        squashY: jAnim.squashY,
        heldProp: shot.id === 5 ? "resume" : shot.id === 7 ? "coffee_mug" : "none",
        light: lightInfo,
      },
      bundle.env.keyLightPos
    );
  }

  if (showOswin) {
    const oAnim = evaluateMicroAnim(frame, FPS, { seed: 303, beats: CAT_CEO_BEATS.oswin, excited: shot.id === 17 });
    const ox = shot.id === 11 ? 1.2 : shot.id === 17 ? -0.35 : 1.05;
    bundle.oswin.setPosition(ox, 0, -0.35);
    bundle.oswin.update(
      cam,
      {
        view: shot.id === 17 ? "front" : "tq",
        flip: ox > 0,
        expression: oAnim.expressionOverride ?? "joy",
        armsDeg: shot.id === 17 ? [45, 45] : [20, 32],
        headTiltDeg: oAnim.headTiltDeg,
        leanDeg: oAnim.leanDeg,
        bobPx: oAnim.bobPx,
        hopMeters: oAnim.hopMeters,
        squashY: oAnim.squashY,
        light: lightInfo,
      },
      bundle.env.keyLightPos
    );
  }

  if (showDigby) {
    const dAnim = evaluateMicroAnim(frame, FPS, { seed: 404, beats: CAT_CEO_BEATS.digby, excited: shot.id === 17 });
    const dx = shot.id === 17 ? 0.45 : 1.08;
    bundle.digby.setPosition(dx, 0, -0.5);
    bundle.digby.update(
      cam,
      {
        view: "tq",
        flip: true,
        expression: dAnim.expressionOverride ?? "embarrassed",
        armsDeg: shot.id === 17 ? [44, 44] : [14, 34],
        headTiltDeg: dAnim.headTiltDeg,
        leanDeg: dAnim.leanDeg,
        bobPx: dAnim.bobPx,
        hopMeters: dAnim.hopMeters,
        squashY: dAnim.squashY,
        heldProp: shot.id === 13 ? "pointer" : "none",
        light: lightInfo,
      },
      bundle.env.keyLightPos
    );
  }

  if (showBarnaby) {
    const bAnim = evaluateMicroAnim(frame, FPS, { seed: 505, beats: CAT_CEO_BEATS.barnaby, excited: true });
    const bx = shot.id === 17 ? 1.2 : -1.05;
    bundle.barnaby.setPosition(bx, 0, -0.32);
    bundle.barnaby.update(
      cam,
      {
        view: "front",
        expression: bAnim.expressionOverride ?? "love",
        armsDeg: [38 + bAnim.armsDeg[0], 42 + bAnim.armsDeg[1]],
        headTiltDeg: bAnim.headTiltDeg,
        leanDeg: bAnim.leanDeg,
        bobPx: bAnim.bobPx,
        hopMeters: bAnim.hopMeters,
        squashY: bAnim.squashY,
        light: lightInfo,
      },
      bundle.env.keyLightPos
    );
  }

  if (showAlfie) {
    const aAnim = evaluateMicroAnim(frame, FPS, { seed: 606, beats: CAT_CEO_BEATS.alfie, excited: shot.id === 21 });
    bundle.alfie.setPosition(shot.id === 21 ? 1.05 : -1.55, 0, -0.25);
    bundle.alfie.update(
      cam,
      {
        view: "tq",
        flip: shot.id === 21,
        expression: aAnim.expressionOverride ?? "confused",
        armsDeg: shot.id === 21 ? [36, 48] : [12, 18],
        headTiltDeg: aAnim.headTiltDeg,
        leanDeg: aAnim.leanDeg,
        bobPx: aAnim.bobPx,
        hopMeters: aAnim.hopMeters,
        squashY: aAnim.squashY,
        heldProp: shot.id === 21 ? "laser_pointer" : "coffee_mug",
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
        bloomIntensity={isBoard ? 0.78 : 0.56}
        bloomThreshold={1.16}
        bloomRadius={0.68}
      />
    </>
  );
};

export const CatCeoShort: React.FC = () => {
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
        dpr={[0.72, 0.72]}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: THREE.NoToneMapping,
        }}
        camera={{ fov: 38, near: 0.1, far: 120 }}
      >
        {shot.scene === "london" && <StreetWalkAct shot={shot} frame={frame} />}
        {(shot.scene === "interview" || shot.scene === "boardroom") && <CorporateOfficeAct shot={shot} frame={frame} />}
      </ThreeCanvas>

      <StampOverlay stamps={CAT_CEO_STAMPS} />
      <PopCaptions words={CAT_CEO_WORDS} enabled />
      <FlashOverlay flashFrames={CAT_CEO_FLASH_FRAMES} />
    </AbsoluteFill>
  );
};
