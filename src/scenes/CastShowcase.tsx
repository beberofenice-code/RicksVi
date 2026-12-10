// CastShowcase: 3 canonical 720x1280 verification stills proving visual quality of RicksVi's
// unique animal cast inside detailed realistically lit PBR 3D worlds with real 3D cast shadows,
// Thin-Lens Bokeh DOF, Selective HDR Bloom, ACES Filmic, and Rick's Clips captions/stamps.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { AnimalRig2D } from "../characters/AnimalRig2D";
import { useCastAssets } from "../characters/castLoader";
import { CastId } from "../characters/types";
import { PopCaptions, StampOverlay } from "../overlays/OverlayLayer";
import { applyCameraState, evaluateShotCamera } from "./cameraDirector";
import { buildLondonStreetEnvironment } from "./environments/LondonStreetEnv";
import { buildScienceStageEnvironment } from "./environments/ScienceStageEnv";
import { buildVegasPoolEnvironment } from "./environments/VegasPoolEnv";
import { createProceduralEnvMap } from "./pbrTextures";
import { CinematicPostFX } from "./postfx";

const SHOWCASE_CAST: CastId[] = ["alfie", "digby", "juniper", "poppy", "otis", "barnaby"];

const LondonShowcase: React.FC = () => {
  const { camera, scene, gl } = useThree();
  const bundle = useMemo(() => {
    const env = buildLondonStreetEnvironment();
    const alfie = new AnimalRig2D("alfie").setPosition(-0.52, 0.14, 0.78);
    const digby = new AnimalRig2D("digby").setPosition(-1.58, 0.14, 0.92);
    const root = new THREE.Group();
    root.add(env.group, alfie.group, digby.group);
    return { env, alfie, digby, root };
  }, []);

  useEffect(() => {
    const envMap = createProceduralEnvMap(gl, "london_sunny");
    scene.environment = envMap;
    scene.background = new THREE.Color("#7cb8ea");
    scene.fog = new THREE.Fog("#a8d2f0", 14, 34);
    return () => {
      envMap.dispose();
      bundle.env.dispose();
      bundle.alfie.dispose();
      bundle.digby.dispose();
    };
  }, [gl, scene, bundle]);

  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(
    {
      id: 1,
      a: 0,
      b: 60,
      scene: "london",
      angleType: "low_dutch",
      posFrom: [-1.1, 1.32, 5.25],
      posTo: [-1.1, 1.32, 5.25],
      lookFrom: [-0.85, 1.18, 0.3],
      lookTo: [-0.85, 1.18, 0.3],
      fov: 40,
      dutchDeg: 3.0,
      handheldAmp: 0,
      bokehStrength: 9.0,
      focusPoint: [-1.0, 1.1, 0.85],
    },
    0,
    30
  );
  applyCameraState(cam, camEval);
  bundle.env.update(1.2, { beamStrength: 0.75, showEgg: true, smokeActive: true });

  const sunLight = {
    tintColor: "#ffdca0",
    tintStrength: 0.08,
    rimColor: "#fff0b8",
    rimSide: 1 as const,
    rimStrength: 0.28,
    brightness: 1.04,
  };
  bundle.alfie.update(
    cam,
    { view: "front", expression: "surprise", armsDeg: [34, 34], headTiltDeg: -6, light: sunLight },
    bundle.env.keyLightPos
  );
  bundle.digby.update(
    cam,
    { view: "tq", expression: "joy", armsDeg: [14, 28], headTiltDeg: 5, heldProp: "frying_pan", light: sunLight },
    bundle.env.keyLightPos
  );

  return (
    <>
      <primitive object={bundle.root} dispose={null} />
      <CinematicPostFX focusDistance={camEval.focusDistance} bokehStrength={camEval.bokehStrength} bloomIntensity={0.65} />
    </>
  );
};

const ScienceShowcase: React.FC = () => {
  const { camera, scene, gl } = useThree();
  const bundle = useMemo(() => {
    const env = buildScienceStageEnvironment();
    const juniper = new AnimalRig2D("juniper").setPosition(-0.28, 0, -0.05);
    const poppy = new AnimalRig2D("poppy").setPosition(0.62, 0, 0.15);
    const root = new THREE.Group();
    root.add(env.group, juniper.group, poppy.group);
    return { env, juniper, poppy, root };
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
      bundle.poppy.dispose();
    };
  }, [gl, scene, bundle]);

  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(
    {
      id: 2,
      a: 0,
      b: 60,
      scene: "science",
      angleType: "foreground_ots",
      posFrom: [0.35, 1.42, 4.45],
      posTo: [0.35, 1.42, 4.45],
      lookFrom: [0.15, 1.22, -0.1],
      lookTo: [0.15, 1.22, -0.1],
      fov: 40,
      dutchDeg: -2.0,
      handheldAmp: 0,
      bokehStrength: 10.5,
      focusPoint: [0.18, 1.15, 0.05],
    },
    0,
    30
  );
  applyCameraState(cam, camEval);
  bundle.env.update(2.4);

  const labLight = {
    tintColor: "#a2c0f0",
    tintStrength: 0.08,
    rimColor: "#ffd26a",
    rimSide: 1 as const,
    rimStrength: 0.34,
    brightness: 1.03,
  };
  bundle.juniper.update(
    cam,
    { view: "tq", expression: "determined", armsDeg: [8, 36], headTiltDeg: 4, heldProp: "pointer", light: labLight },
    bundle.env.keyLightPos
  );
  bundle.poppy.update(
    cam,
    { view: "front", expression: "surprise", armsDeg: [24, 24], headTiltDeg: -6, light: labLight },
    bundle.env.keyLightPos
  );

  return (
    <>
      <primitive object={bundle.root} dispose={null} />
      <CinematicPostFX focusDistance={camEval.focusDistance} bokehStrength={camEval.bokehStrength} bloomIntensity={0.78} />
    </>
  );
};

const VegasShowcase: React.FC = () => {
  const { camera, scene, gl } = useThree();
  const bundle = useMemo(() => {
    const env = buildVegasPoolEnvironment();
    const otis = new AnimalRig2D("otis").setPosition(-0.56, 0, 0.72);
    const barnaby = new AnimalRig2D("barnaby").setPosition(0.52, 0, 0.92);
    const root = new THREE.Group();
    root.add(env.group, otis.group, barnaby.group);
    return { env, otis, barnaby, root };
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
      bundle.barnaby.dispose();
    };
  }, [gl, scene, bundle]);

  const cam = camera as THREE.PerspectiveCamera;
  const camEval = evaluateShotCamera(
    {
      id: 3,
      a: 0,
      b: 60,
      scene: "vegas",
      angleType: "two_shot",
      posFrom: [-0.08, 1.38, 5.15],
      posTo: [-0.08, 1.38, 5.15],
      lookFrom: [-0.02, 1.25, 0.2],
      lookTo: [-0.02, 1.25, 0.2],
      fov: 40,
      dutchDeg: -2.5,
      handheldAmp: 0,
      bokehStrength: 9.0,
      focusPoint: [0.0, 1.05, 0.8],
    },
    0,
    30
  );
  applyCameraState(cam, camEval);
  bundle.env.update(1.5);

  const vegasLight = {
    tintColor: "#ffe0a6",
    tintStrength: 0.1,
    rimColor: "#fff5cc",
    rimSide: -1 as const,
    rimStrength: 0.34,
    brightness: 1.05,
  };
  bundle.otis.update(
    cam,
    { view: "front", expression: "fear", armsDeg: [40, 40], headTiltDeg: -10, hopMeters: 0.12, light: vegasLight },
    bundle.env.keyLightPos
  );
  bundle.barnaby.update(
    cam,
    { view: "tq", expression: "love", armsDeg: [22, 32], headTiltDeg: 8, heldProp: "baguette", light: vegasLight },
    bundle.env.keyLightPos
  );

  return (
    <>
      <primitive object={bundle.root} dispose={null} />
      <CinematicPostFX focusDistance={camEval.focusDistance} bokehStrength={camEval.bokehStrength} bloomIntensity={0.8} />
    </>
  );
};

export const CastShowcase: React.FC = () => {
  const frame = useCurrentFrame();
  const ready = useCastAssets(SHOWCASE_CAST);
  if (!ready) return <AbsoluteFill style={{ backgroundColor: "#0e1218" }} />;

  const captionByFrame = [
    { text: "MELTED A CAR", hi: 0 },
    { text: "MAGNIFYING GLASS", hi: 1 },
    { text: "SAME ARCHITECT!", hi: 1 },
  ];
  const cap = captionByFrame[frame] ?? captionByFrame[0];

  return (
    <AbsoluteFill style={{ backgroundColor: "#0e1218" }}>
      <ThreeCanvas
        width={720}
        height={1280}
        shadows="percentage"
        dpr={[1, 1]}
        gl={{ antialias: true, powerPreference: "high-performance", toneMapping: THREE.NoToneMapping }}
        camera={{ fov: 38, near: 0.1, far: 120 }}
      >
        {frame === 0 && <LondonShowcase />}
        {frame === 1 && <ScienceShowcase />}
        {frame >= 2 && <VegasShowcase />}
      </ThreeCanvas>

      {frame === 2 && (
        <StampOverlay
          stamps={[{ text: "LAS VEGAS, 2010", subtext: "VDARA DEATH RAY", startFrame: 0, endFrame: 10, tiltDeg: -3 }]}
        />
      )}
      <PopCaptions staticText={cap.text} staticHighlightIndex={cap.hi} />
    </AbsoluteFill>
  );
};
